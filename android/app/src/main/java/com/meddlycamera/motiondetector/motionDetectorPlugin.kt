package com.meddlycamera.motiondetector
import android.graphics.Bitmap
import android.graphics.ImageFormat
import android.graphics.YuvImage
import android.media.Image
import android.util.Log
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.objects.ObjectDetection
import com.google.mlkit.vision.objects.defaults.ObjectDetectorOptions
import com.mrousavy.camera.frameprocessors.Frame
import com.mrousavy.camera.frameprocessors.FrameProcessorPlugin
import com.mrousavy.camera.frameprocessors.VisionCameraProxy
import java.io.ByteArrayOutputStream
import java.nio.ByteBuffer

class motionDetectorPlugin(
  proxy: VisionCameraProxy,
  options: Map<String, Any>?,
) : FrameProcessorPlugin() {
  private val objectDetector =
    ObjectDetection.getClient(
      ObjectDetectorOptions
        .Builder()
        .setDetectorMode(ObjectDetectorOptions.STREAM_MODE) // Real-time detection
        .enableMultipleObjects()
        .enableClassification()
        .build(),
    )

  private val previousObjects = mutableMapOf<Int, Pair<Int, Int>>() // Stores trackingId and (x, y)

  private val lastLoggedTimes = mutableMapOf<Int, Long>() // Store last log time per object
  private val objectPositions = mutableMapOf<Int, Pair<Int, Int>>() // Store last position
  private val logDelay = 500 // Delay in milliseconds

  override fun callback(
    frame: Frame,
    arguments: Map<String, Any>?,
  ): Any? {
    val image = frame.image ?: return null
    val inputImage = convertFrameToInputImage(image) ?: return null

    val motionEvents = mutableListOf<Map<String, Any>>() // Store motion data

    val latch = Object() // Synchronization object
    objectDetector
      .process(inputImage)
      .addOnSuccessListener { detectedObjects ->
        val currentTime = System.currentTimeMillis()

        for (detectedObject in detectedObjects) {
          val trackingId = detectedObject.trackingId ?: continue
          val boundingBox = detectedObject.boundingBox
          val centerX = (boundingBox.left + boundingBox.right) / 2
          val centerY = (boundingBox.top + boundingBox.bottom) / 2

          val labels = detectedObject.labels.map { it.text }
          val previousPosition = objectPositions[trackingId]

          if (previousPosition != null) {
            val (prevX, prevY) = previousPosition
            val dx = Math.abs(centerX - prevX)
            val dy = Math.abs(centerY - prevY)

            // Use distance and time threshold
            val distance = Math.hypot((centerX - prevX).toDouble(), (centerY - prevY).toDouble())
            val lastTime = lastLoggedTimes[trackingId] ?: 0L

            if (distance > 5.0 && currentTime - lastTime > logDelay) {
              lastLoggedTimes[trackingId] = currentTime
              motionEvents.add(
                mapOf(
                  "trackingId" to trackingId,
                  "from" to mapOf("x" to prevX, "y" to prevY),
                  "to" to mapOf("x" to centerX, "y" to centerY),
                  "labels" to labels,
                )
              )
            }
          }

          objectPositions[trackingId] = Pair(centerX, centerY)
        }

        synchronized(latch) { latch.notify() }
      }
      .addOnFailureListener { e ->
        Log.e("ObjectDetection", "Detection failed: ${e.message}")
        synchronized(latch) { latch.notify() }
      }

    synchronized(latch) { latch.wait(1000) } // Wait for completion

    // 👇 This boolean will be used to signal motion detection
    return mapOf("motion" to motionEvents.isNotEmpty())
  }

  private fun convertFrameToInputImage(image: Image): InputImage? =
    try {
      val bitmap = imageToBitmap(image)
      bitmap?.let { InputImage.fromBitmap(it, 0) }
    } catch (e: Exception) {
      Log.e("ObjectDetection", "Failed to convert image: ${e.message}")
      null
    }

  private fun imageToBitmap(image: Image): Bitmap? =
    try {
      val yBuffer: ByteBuffer = image.planes[0].buffer
      val uBuffer: ByteBuffer = image.planes[1].buffer
      val vBuffer: ByteBuffer = image.planes[2].buffer

      val ySize: Int = yBuffer.remaining()
      val uSize: Int = uBuffer.remaining()
      val vSize: Int = vBuffer.remaining()

      val nv21 = ByteArray(ySize + uSize + vSize)

      yBuffer.get(nv21, 0, ySize)
      uBuffer.get(nv21, ySize, uSize)
      vBuffer.get(nv21, ySize + uSize, vSize)

      val yuvImage = YuvImage(nv21, ImageFormat.NV21, image.width, image.height, null)
      val out = ByteArrayOutputStream()
      yuvImage.compressToJpeg(android.graphics.Rect(0, 0, image.width, image.height), 100, out)
      val imageBytes = out.toByteArray()
      android.graphics.BitmapFactory.decodeByteArray(imageBytes, 0, imageBytes.size)
    } catch (e: Exception) {
      Log.e("ObjectDetection", "Error converting Image to Bitmap: ${e.message}")
      null
    }
}