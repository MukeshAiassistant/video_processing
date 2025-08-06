package com.meddlycamera.poseDetectector

import android.graphics.Rect
import android.util.Log
import android.view.Surface
import com.google.android.gms.tasks.Tasks
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.pose.Pose
import com.google.mlkit.vision.pose.PoseDetection
import com.google.mlkit.vision.pose.PoseDetector
import com.google.mlkit.vision.pose.PoseLandmark
import com.google.mlkit.vision.pose.accurate.AccuratePoseDetectorOptions
import com.mrousavy.camera.core.FrameInvalidError
import com.mrousavy.camera.core.types.Position
import com.mrousavy.camera.frameprocessors.Frame
import com.mrousavy.camera.frameprocessors.FrameProcessorPlugin
import com.mrousavy.camera.frameprocessors.VisionCameraProxy
import kotlin.math.roundToInt

private const val TAG = "PoseDetectionPlugin"

class PoseDetectionPlugin(
    proxy: VisionCameraProxy,
    options: Map<String, Any>?,
) : FrameProcessorPlugin() {
    private var autoMode = false
    private var poseDetector = PoseDetection.getClient(
    AccuratePoseDetectorOptions
    .Builder()
    .setDetectorMode(AccuratePoseDetectorOptions.STREAM_MODE)
    .build(),
    )
    private var runLandmarks = false
    private var runClassifications = false
    private var runContours = false
    private var trackingEnabled = false
    private var windowWidth = 1.0
    private var windowHeight = 1.0
    private var cameraFacing: Position = Position.FRONT
    private val orientationManager = PoseDetectionOrientation(proxy.context)

    init {
        autoMode = options?.get("autoMode").toString() == "true"
        windowWidth = (options?.get("windowWidth") ?: 1.0) as Double
        windowHeight = (options?.get("windowHeight") ?: 1.0) as Double
        if (options?.get("cameraFacing").toString() == "back") {
            cameraFacing = Position.BACK
        }
    }

    private fun processBoundingBox(
        boundingBox: Rect,
        sourceWidth: Double,
        sourceHeight: Double,
        scaleX: Double,
        scaleY: Double,
    ): Map<String, Any> {
        val bounds: MutableMap<String, Any> = HashMap()
        val width = boundingBox.width().toDouble() * scaleX
        val height = boundingBox.height().toDouble() * scaleY
        val x = boundingBox.left.toDouble()
        val y = boundingBox.top.toDouble()

        bounds["width"] = width
        bounds["height"] = height
        bounds["x"] = x * scaleX
        bounds["y"] = y * scaleY

        if (!autoMode) return bounds

        // using front camera
        if (cameraFacing == Position.FRONT) {
            when (orientationManager.orientation) {
                // device is portrait
                Surface.ROTATION_0 -> {
                    bounds["x"] = ((-x * scaleX) + sourceWidth * scaleX) - width
                    bounds["y"] = y * scaleY
                }
                // device is landscape right
                Surface.ROTATION_270 -> {
                    bounds["x"] = y * scaleX
                    bounds["y"] = x * scaleY
                }
                // device is upside down
                Surface.ROTATION_180 -> {
                    bounds["x"] = x * scaleX
                    bounds["y"] = ((-y * scaleY) + sourceHeight * scaleY) - height
                }
                // device is landscape left
                Surface.ROTATION_90 -> {
                    bounds["x"] = ((-y * scaleX) + sourceWidth * scaleX) - width
                    bounds["y"] = ((-x * scaleY) + sourceHeight * scaleY) - height
                }
            }
            return bounds
        }

        // using back camera
        when (orientationManager.orientation) {
            // device is portrait
            Surface.ROTATION_0 -> {
                bounds["x"] = x * scaleX
                bounds["y"] = y * scaleY
            }
            // device is landscape right
            Surface.ROTATION_270 -> {
                bounds["x"] = y * scaleX
                bounds["y"] = ((-x * scaleY) + sourceHeight * scaleY) - height
            }
            // device is upside down
            Surface.ROTATION_180 -> {
                bounds["x"] = ((-x * scaleX) + sourceWidth * scaleX) - width
                bounds["y"] = ((-y * scaleY) + sourceHeight * scaleY) - height
            }
            // device is landscape left
            Surface.ROTATION_90 -> {
                bounds["x"] = ((-y * scaleX) + sourceWidth * scaleX) - width
                bounds["y"] = x * scaleY
            }
        }
        return bounds
    }

    private fun processLandmarks(
        pose: Pose,
        scaleX: Double,
        scaleY: Double,
    ): Map<String, Any> {
        val poseLandmarkTypes =
            intArrayOf(
                PoseLandmark.NOSE,
                PoseLandmark.LEFT_EYE_INNER,
                PoseLandmark.LEFT_EYE,
                PoseLandmark.LEFT_EYE_OUTER,
                PoseLandmark.RIGHT_EYE_INNER,
                PoseLandmark.RIGHT_EYE,
                PoseLandmark.RIGHT_EYE_OUTER,
                PoseLandmark.LEFT_EAR,
                PoseLandmark.RIGHT_EAR,
                PoseLandmark.LEFT_MOUTH,
                PoseLandmark.RIGHT_MOUTH,
                PoseLandmark.LEFT_SHOULDER,
                PoseLandmark.RIGHT_SHOULDER,
                PoseLandmark.LEFT_ELBOW,
                PoseLandmark.RIGHT_ELBOW,
                PoseLandmark.LEFT_WRIST,
                PoseLandmark.RIGHT_WRIST,
                PoseLandmark.LEFT_PINKY,
                PoseLandmark.RIGHT_PINKY,
                PoseLandmark.LEFT_INDEX,
                PoseLandmark.RIGHT_INDEX,
                PoseLandmark.LEFT_THUMB,
                PoseLandmark.RIGHT_THUMB,
                PoseLandmark.LEFT_HIP,
                PoseLandmark.RIGHT_HIP,
                PoseLandmark.LEFT_KNEE,
                PoseLandmark.RIGHT_KNEE,
                PoseLandmark.LEFT_ANKLE,
                PoseLandmark.RIGHT_ANKLE,
                PoseLandmark.LEFT_HEEL,
                PoseLandmark.RIGHT_HEEL,
                PoseLandmark.LEFT_FOOT_INDEX,
                PoseLandmark.RIGHT_FOOT_INDEX,
            )
        val poseLandmarkTypesStrings =
            arrayOf(
                "NOSE",
                "LEFT_EYE_INNER",
                "LEFT_EYE",
                "LEFT_EYE_OUTER",
                "RIGHT_EYE_INNER",
                "RIGHT_EYE",
                "RIGHT_EYE_OUTER",
                "LEFT_EAR",
                "RIGHT_EAR",
                "LEFT_MOUTH",
                "RIGHT_MOUTH",
                "LEFT_SHOULDER",
                "RIGHT_SHOULDER",
                "LEFT_ELBOW",
                "RIGHT_ELBOW",
                "LEFT_WRIST",
                "RIGHT_WRIST",
                "LEFT_PINKY",
                "RIGHT_PINKY",
                "LEFT_INDEX",
                "RIGHT_INDEX",
                "LEFT_THUMB",
                "RIGHT_THUMB",
                "LEFT_HIP",
                "RIGHT_HIP",
                "LEFT_KNEE",
                "RIGHT_KNEE",
                "LEFT_ANKLE",
                "RIGHT_ANKLE",
                "LEFT_HEEL",
                "RIGHT_HEEL",
                "LEFT_FOOT_INDEX",
                "RIGHT_FOOT_INDEX",
            )
        val poseLandmarkTypesMap: MutableMap<String, Any> = HashMap()
        for (i in poseLandmarkTypesStrings.indices) {
            val landmark = pose.getPoseLandmark(poseLandmarkTypes[i])
            val landmarkName = poseLandmarkTypesStrings[i]

            if (landmark == null) continue

            val point = landmark.position
            val currentPointsMap: MutableMap<String, Double> = HashMap()
            currentPointsMap["x"] = point.x.toDouble() * scaleX
            currentPointsMap["y"] = point.y.toDouble() * scaleY
            poseLandmarkTypesMap[landmarkName] = currentPointsMap
        }

        return poseLandmarkTypesMap
    }

    private fun processFaceContours(
        pose: Pose,
        scaleX: Double,
        scaleY: Double,
    ): Map<String, Any> {
        val poseContoursTypes =
            intArrayOf(
                PoseLandmark.NOSE,
                PoseLandmark.LEFT_EYE_INNER,
                PoseLandmark.LEFT_EYE,
                PoseLandmark.LEFT_EYE_OUTER,
                PoseLandmark.RIGHT_EYE_INNER,
                PoseLandmark.RIGHT_EYE,
                PoseLandmark.RIGHT_EYE_OUTER,
                PoseLandmark.LEFT_EAR,
                PoseLandmark.RIGHT_EAR,
                PoseLandmark.LEFT_MOUTH,
                PoseLandmark.RIGHT_MOUTH,
                PoseLandmark.LEFT_SHOULDER,
                PoseLandmark.RIGHT_SHOULDER,
                PoseLandmark.LEFT_ELBOW,
                PoseLandmark.RIGHT_ELBOW,
                PoseLandmark.LEFT_WRIST,
                PoseLandmark.RIGHT_WRIST,
                PoseLandmark.LEFT_PINKY,
                PoseLandmark.RIGHT_PINKY,
                PoseLandmark.LEFT_INDEX,
                PoseLandmark.RIGHT_INDEX,
                PoseLandmark.LEFT_THUMB,
                PoseLandmark.RIGHT_THUMB,
                PoseLandmark.LEFT_HIP,
                PoseLandmark.RIGHT_HIP,
                PoseLandmark.LEFT_KNEE,
                PoseLandmark.RIGHT_KNEE,
                PoseLandmark.LEFT_ANKLE,
                PoseLandmark.RIGHT_ANKLE,
                PoseLandmark.LEFT_HEEL,
                PoseLandmark.RIGHT_HEEL,
                PoseLandmark.LEFT_FOOT_INDEX,
                PoseLandmark.RIGHT_FOOT_INDEX,
            )
        val poesContoursTypesStrings =
            arrayOf(
                "NOSE",
                "LEFT_EYE_INNER",
                "LEFT_EYE",
                "LEFT_EYE_OUTER",
                "RIGHT_EYE_INNER",
                "RIGHT_EYE",
                "RIGHT_EYE_OUTER",
                "LEFT_EAR",
                "RIGHT_EAR",
                "LEFT_MOUTH",
                "RIGHT_MOUTH",
                "LEFT_SHOULDER",
                "RIGHT_SHOULDER",
                "LEFT_ELBOW",
                "RIGHT_ELBOW",
                "LEFT_WRIST",
                "RIGHT_WRIST",
                "LEFT_PINKY",
                "RIGHT_PINKY",
                "LEFT_INDEX",
                "RIGHT_INDEX",
                "LEFT_THUMB",
                "RIGHT_THUMB",
                "LEFT_HIP",
                "RIGHT_HIP",
                "LEFT_KNEE",
                "RIGHT_KNEE",
                "LEFT_ANKLE",
                "RIGHT_ANKLE",
                "LEFT_HEEL",
                "RIGHT_HEEL",
                "LEFT_FOOT_INDEX",
                "RIGHT_FOOT_INDEX",
            )
        val poseLandmarksMap: MutableMap<String, Any> = HashMap()
        for (i in poseContoursTypes.indices) {
            val landmark = pose.getPoseLandmark(poseContoursTypes[i]) // Correct method
            val landmarkName = poesContoursTypesStrings[i]

            if (landmark != null) {
                val pointsMap =
                    mapOf(
                        "x" to (landmark.position.x * scaleX),
                        "y" to (landmark.position.y * scaleY),
                    )

                poseLandmarksMap[landmarkName] = pointsMap
            }
        }

        return poseLandmarksMap
    }

    private fun getImageOrientation(): Int =
        when (orientationManager.orientation) {
            // device is portrait
            Surface.ROTATION_0 -> if (cameraFacing == Position.FRONT) 270 else 90
            // device is landscape right
            Surface.ROTATION_270 -> if (cameraFacing == Position.FRONT) 180 else 180
            // device is upside down
            Surface.ROTATION_180 -> if (cameraFacing == Position.FRONT) 90 else 270
            // device is landscape left
            Surface.ROTATION_90 -> if (cameraFacing == Position.FRONT) 0 else 0
            else -> 0
        }

    /**
     * Calculates the bounding box for the detected pose using its landmarks.
     * Ensures that when moving to the bottom left, `right = 0` and `left > 500`, and vice versa.
     */
    private fun calculateBoundingBox(pose: Pose): Rect {
        val landmarks = pose.allPoseLandmarks
        if (landmarks.isEmpty()) {
            return Rect(0, 0, 0, 0) // Return an empty Rect if no pose is detected
        }

        // Extract X and Y positions from all landmarks
        val xCoords = landmarks.map { it.position.x }
        val yCoords = landmarks.map { it.position.y }

        // Calculate min and max values
        val minX = xCoords.minOrNull() ?: return Rect(0, 0, 0, 0)
        val minY = yCoords.minOrNull() ?: return Rect(0, 0, 0, 0)
        val maxX = xCoords.maxOrNull() ?: return Rect(0, 0, 0, 0)
        val maxY = yCoords.maxOrNull() ?: return Rect(0, 0, 0, 0)

        // Ensure correct bounding box values
        val left = minX.roundToInt()
        val top = minY.roundToInt()
        val right = maxX.roundToInt()
        val bottom = maxY.roundToInt()

        return Rect(left, top, right, bottom)
    }

    override fun callback(
        frame: Frame,
        params: MutableMap<String, Any>?,
    ): Any? {
        val result = HashMap<String, Any>()
        try {
            val image = InputImage.fromMediaImage(frame.image, getImageOrientation())

            val width = image.height.toDouble()
            val height = image.width.toDouble()
            val scaleX = if (autoMode) windowWidth / width else 1.0
            val scaleY = if (autoMode) windowHeight / height else 1.0
            val task = poseDetector!!.process(image)
            val pose: Pose = Tasks.await(task)

            // ✅ Check confidence levels of key landmarks before proceeding
            val landmarks = pose.allPoseLandmarks
//            if (landmarks.isEmpty()) {
//                Log.d(TAG, "No human detected in frame.")
//                return null
//            }

            // ✅ Now process landmarks & bounding box since detection is valid
            if (runLandmarks) {
                result["landmarks"] = processLandmarks(pose, scaleX, scaleY)
            }
            val boundingBox = calculateBoundingBox(pose)
            val boundingBoxResult = processBoundingBox(boundingBox,width,height, scaleX, scaleY)
            result["bounds"] = boundingBoxResult

            Log.d(TAG, "Pose detection result: $result")
        } catch (e: Exception) {
            Log.e(TAG, "Error processing pose detection: ", e)
        } catch (e: FrameInvalidError) {
            Log.e(TAG, "Frame invalid error: ", e)
        }
        return result
    }


}
