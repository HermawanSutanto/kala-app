package com.kala.memo.widget

import android.net.Uri
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.face.FaceDetection
import com.google.mlkit.vision.face.FaceDetectorOptions
import java.io.File
import kotlin.math.max
import kotlin.math.min

class KalaFaceDetectorModule(private val reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {

  override fun getName(): String = "KalaFaceDetector"

  private fun fallbackMap() = Arguments.createMap().apply {
    putInt("faceCount", 0)
    putDouble("focalX", 0.5)
    putDouble("focalY", 0.5)
    putDouble("smileScore", 0.0)
    putBoolean("hasSmile", false)
    putInt("width", 0)
    putInt("height", 0)
  }

  @ReactMethod
  fun detectFaces(uriString: String, promise: Promise) {
    try {
      val normalized = if (uriString.startsWith("/")) {
        Uri.fromFile(File(uriString)).toString()
      } else {
        uriString
      }

      val image = InputImage.fromFilePath(reactContext, Uri.parse(normalized))
      val rot = image.rotationDegrees
      val uprightW = if (rot == 90 || rot == 270) image.height else image.width
      val uprightH = if (rot == 90 || rot == 270) image.width else image.height

      val options = FaceDetectorOptions.Builder()
        .setPerformanceMode(FaceDetectorOptions.PERFORMANCE_MODE_ACCURATE)
        .setClassificationMode(FaceDetectorOptions.CLASSIFICATION_MODE_ALL)
        .setMinFaceSize(0.08f)
        .build()

      val detector = FaceDetection.getClient(options)
      detector.process(image)
        .addOnSuccessListener { faces ->
          if (faces.isNullOrEmpty() || uprightW <= 0 || uprightH <= 0) {
            val map = fallbackMap().apply {
              putInt("width", uprightW)
              putInt("height", uprightH)
            }
            promise.resolve(map)
            return@addOnSuccessListener
          }

          var minX = Int.MAX_VALUE
          var minY = Int.MAX_VALUE
          var maxX = Int.MIN_VALUE
          var maxY = Int.MIN_VALUE
          var maxSmile = 0.0

          for (face in faces) {
            val box = face.boundingBox
            minX = min(minX, box.left)
            minY = min(minY, box.top)
            maxX = max(maxX, box.right)
            maxY = max(maxY, box.bottom)
            val smileProb = face.smilingProbability
            if (smileProb != null && smileProb > maxSmile) {
              maxSmile = smileProb.toDouble()
            }
          }

          val centerX = ((minX + maxX) / 2.0) / uprightW.toDouble()
          val centerY = ((minY + maxY) / 2.0) / uprightH.toDouble()

          val map = Arguments.createMap().apply {
            putInt("faceCount", faces.size)
            putDouble("focalX", centerX.coerceIn(0.05, 0.95))
            putDouble("focalY", centerY.coerceIn(0.05, 0.95))
            putDouble("smileScore", maxSmile)
            putBoolean("hasSmile", maxSmile >= 0.65)
            putInt("width", uprightW)
            putInt("height", uprightH)
          }
          promise.resolve(map)
        }
        .addOnFailureListener {
          promise.resolve(fallbackMap())
        }
        .addOnCompleteListener {
          detector.close()
        }
    } catch (_: Exception) {
      promise.resolve(fallbackMap())
    }
  }
}
