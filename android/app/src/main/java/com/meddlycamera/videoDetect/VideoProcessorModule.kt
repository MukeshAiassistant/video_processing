package com.meddlycamera.videoDetect

import android.content.ContentResolver
import android.media.MediaMetadataRetriever
import android.net.Uri
import android.util.Log
import com.facebook.react.bridge.*
import com.facebook.react.modules.core.DeviceEventManagerModule
import com.google.android.gms.tasks.Tasks
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.pose.PoseDetection
import com.google.mlkit.vision.pose.defaults.PoseDetectorOptions
import kotlinx.coroutines.*
import kotlin.Exception

class VideoProcessorModule(reactContext: ReactApplicationContext) : ReactContextBaseJavaModule(reactContext) {

    private val scope = CoroutineScope(Dispatchers.IO + SupervisorJob()) // Coroutine Scope for Processing

    override fun getName(): String {
        return "VideoProcessor"
    }

    @ReactMethod
    fun processVideo(params: ReadableMap, promise: Promise) {
        val retriever = MediaMetadataRetriever()
        val videoUri = params.getString("videoUri") ?: return promise.reject("NO_VIDEO_URI", "Video URI is required")
        val displayedWidth = if (params.hasKey("width")) params.getDouble("width").toFloat() else 1920f
        val displayedHeight = if (params.hasKey("height")) params.getDouble("height").toFloat() else 1080f

        try {
            val uri = Uri.parse(videoUri)
            val contentResolver: ContentResolver = reactApplicationContext.contentResolver
            Log.d("VideoProcessor", "Received video URI: $videoUri")

            // ✅ Open file descriptor safely
            val assetFileDescriptor = contentResolver.openAssetFileDescriptor(uri, "r")
            if (assetFileDescriptor != null) {
                retriever.setDataSource(assetFileDescriptor.fileDescriptor)
                assetFileDescriptor.close() // Close descriptor after use
            } else {
                promise.reject("VIDEO_ERROR", "Could not open file descriptor")
                return
            }

            // ✅ Configure Pose Detector
            val poseDetector = PoseDetection.getClient(
                PoseDetectorOptions.Builder()
                    .setDetectorMode(PoseDetectorOptions.SINGLE_IMAGE_MODE)
                    .build()
            )

            // ✅ Process frames asynchronously
            scope.launch {
                try {
                    // ✅ Get original video dimensions
                    val videoWidth = retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_VIDEO_WIDTH)?.toFloat() ?: 1f
                    val videoHeight = retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_VIDEO_HEIGHT)?.toFloat() ?: 1f


                    val videoAspect = videoWidth / videoHeight
                    val displayAspect = displayedWidth / displayedHeight

                    val scaleFactor: Float
                    val offsetX: Float
                    val offsetY: Float

                    if (videoAspect > displayAspect) {
                        // Letterbox top & bottom (pillarbox)
                        scaleFactor = displayedWidth / videoWidth
                        val actualHeight = videoHeight * scaleFactor
                        offsetX = 0f
                        offsetY = (displayedHeight - actualHeight) / 2f
                    } else {
                        // Letterbox left & right
                        scaleFactor = displayedHeight / videoHeight
                        val actualWidth = videoWidth * scaleFactor
                        offsetX = (displayedWidth - actualWidth) / 2f
                        offsetY = 0f
                    }

                    val durationMs = retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_DURATION)?.toLong() ?: 0L
                    val durationUs = durationMs * 1_000 // Convert to microseconds
                    val frameRate = retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_CAPTURE_FRAMERATE)?.toFloatOrNull() ?: 30f
                    val frameInterval = (1_000_000L / frameRate).toLong()

                    var currentTimeUs = 0L
                    val startTimeMs = System.currentTimeMillis()

                    while (true) {
                        val elapsedMs = System.currentTimeMillis() - startTimeMs
                        if (elapsedMs >= durationMs) break  // ✅ Stop exactly when the video ends

                        val frameBitmap = retriever.getFrameAtTime(currentTimeUs, MediaMetadataRetriever.OPTION_CLOSEST)
                        if (frameBitmap != null) {
                            val image = InputImage.fromBitmap(frameBitmap, 0)
                            val pose = Tasks.await(poseDetector.process(image))
                            val boundingBox = getPoseBoundingBox(pose)

                            // ✅ Ensure non-null bounding box values with defaults
                            val x = (boundingBox["x"] as? Float ?: 0f) * scaleFactor + offsetX
                            val y = (boundingBox["y"] as? Float ?: 0f) * scaleFactor + offsetY
                            val width = (boundingBox["width"] as? Float ?: 0f) * scaleFactor
                            val height = (boundingBox["height"] as? Float ?: 0f) * scaleFactor


                            // ✅ Create a properly structured bounding box
                            val scaledBoundingBox = mapOf("x" to x, "y" to y, "width" to width, "height" to height)

                            val frameData = mapOf("time" to currentTimeUs, "boundingBox" to scaledBoundingBox)
                            sendEventToReactNative(frameData)

                            Log.d("FrameProcessing", "Processed frame at $currentTimeUs µs")
                        }

                        currentTimeUs += frameInterval
                        delay((currentTimeUs / 1_000 - elapsedMs).coerceAtLeast(0))
                    }

                    Log.d("VideoProcessor", "Frame processing completed.")
                    sendEventToReactNative(mapOf("status" to "completed"))

                } catch (e: Exception) {
                    promise.reject("PROCESS_ERROR", e.message)
                } finally {
                    retriever.release()
                }
            }



        } catch (e: Exception) {
            promise.reject("VIDEO_ERROR", "Failed to process video: ${e.message}")
        }
    }

    // ✅ Function to extract bounding box from Pose
    private fun getPoseBoundingBox(pose: com.google.mlkit.vision.pose.Pose): Map<String, Any> {
        val landmarks = pose.allPoseLandmarks
        if (landmarks.isEmpty()) return emptyMap()

        val xCoords = landmarks.map { it.position.x }
        val yCoords = landmarks.map { it.position.y }

        val left = xCoords.minOrNull() ?: 0f
        val right = xCoords.maxOrNull() ?: 0f
        val top = yCoords.minOrNull() ?: 0f
        val bottom = yCoords.maxOrNull() ?: 0f

        return mapOf(
            "x" to left,
            "y" to top,
            "width" to (right - left),
            "height" to (bottom - top)
        )
    }

    // ✅ Send Bounding Box Data to React Native in Real-Time
    private fun sendEventToReactNative(frameData: Map<String, Any>) {
        reactApplicationContext
            .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
            ?.emit("onBoundingBoxDetected", Arguments.makeNativeMap(frameData))
    }

    // Required for NativeEventEmitter
    @ReactMethod
    fun addListener(eventName: String) {}

    @ReactMethod
    fun removeListeners(count: Int) {}

}
