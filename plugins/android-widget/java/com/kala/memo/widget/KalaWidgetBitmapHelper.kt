package com.kala.memo.widget

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.Path
import android.graphics.Rect
import android.graphics.RectF
import androidx.exifinterface.media.ExifInterface
import java.io.File
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

object KalaWidgetBitmapHelper {
  fun decodeSmartRoundedBitmap(
    path: String?,
    targetWidthPx: Int,
    targetHeightPx: Int,
    focalX: Float,
    focalY: Float,
    cornerRadiusPx: Float
  ): Bitmap? {
    if (path.isNullOrBlank()) return null
    val file = File(path)
    if (!file.exists()) return null

    var sampled: Bitmap? = null
    var upright: Bitmap? = null
    return try {
      val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
      BitmapFactory.decodeFile(file.absolutePath, bounds)
      if (bounds.outWidth <= 0 || bounds.outHeight <= 0) return null

      val maxOriginalDim = max(bounds.outWidth, bounds.outHeight)
      val targetMax = max(targetWidthPx, targetHeightPx)
      var sampleSize = 1
      while (maxOriginalDim / (sampleSize * 2) >= targetMax) {
        sampleSize *= 2
      }

      val opts = BitmapFactory.Options().apply { inSampleSize = sampleSize }
      sampled = BitmapFactory.decodeFile(file.absolutePath, opts) ?: return null
      upright = applyExifOrientation(sampled, file.absolutePath)

      val srcW = upright.width
      val srcH = upright.height
      if (srcW <= 0 || srcH <= 0) return null

      val targetRatio = targetWidthPx.toFloat() / targetHeightPx.toFloat()
      val srcRatio = srcW.toFloat() / srcH.toFloat()

      val cropW: Int
      val cropH: Int
      if (srcRatio > targetRatio) {
        cropH = srcH
        cropW = max(1, (srcH * targetRatio).roundToInt())
      } else {
        cropW = srcW
        cropH = max(1, (srcW / targetRatio).roundToInt())
      }

      val fx = focalX.coerceIn(0.05f, 0.95f)
      val fy = focalY.coerceIn(0.05f, 0.95f)

      val idealLeft = (fx * srcW - cropW / 2f).roundToInt()
      val idealTop = (fy * srcH - cropH / 2f).roundToInt()
      val left = min(max(0, idealLeft), max(0, srcW - cropW))
      val top = min(max(0, idealTop), max(0, srcH - cropH))

      val out = Bitmap.createBitmap(targetWidthPx, targetHeightPx, Bitmap.Config.ARGB_8888)
      val canvas = Canvas(out)
      val paint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG)

      val pathClip = Path()
      val dstRectF = RectF(0f, 0f, targetWidthPx.toFloat(), targetHeightPx.toFloat())
      pathClip.addRoundRect(dstRectF, cornerRadiusPx, cornerRadiusPx, Path.Direction.CW)
      canvas.clipPath(pathClip)

      val srcRect = Rect(left, top, left + cropW, top + cropH)
      canvas.drawBitmap(upright, srcRect, dstRectF, paint)
      out
    } catch (_: Exception) {
      null
    } finally {
      if (upright != null && upright != sampled && !upright.isRecycled) {
        upright.recycle()
      }
      if (sampled != null && !sampled.isRecycled) {
        sampled.recycle()
      }
    }
  }

  private fun applyExifOrientation(bitmap: Bitmap, filePath: String): Bitmap {
    val orientation = try {
      ExifInterface(filePath).getAttributeInt(
        ExifInterface.TAG_ORIENTATION,
        ExifInterface.ORIENTATION_NORMAL
      )
    } catch (_: Exception) {
      ExifInterface.ORIENTATION_NORMAL
    }

    val matrix = Matrix()
    when (orientation) {
      ExifInterface.ORIENTATION_ROTATE_90 -> matrix.postRotate(90f)
      ExifInterface.ORIENTATION_ROTATE_180 -> matrix.postRotate(180f)
      ExifInterface.ORIENTATION_ROTATE_270 -> matrix.postRotate(270f)
      ExifInterface.ORIENTATION_FLIP_HORIZONTAL -> matrix.postScale(-1f, 1f)
      ExifInterface.ORIENTATION_FLIP_VERTICAL -> matrix.postScale(1f, -1f)
      ExifInterface.ORIENTATION_TRANSPOSE -> {
        matrix.postRotate(90f)
        matrix.postScale(-1f, 1f)
      }
      ExifInterface.ORIENTATION_TRANSVERSE -> {
        matrix.postRotate(270f)
        matrix.postScale(-1f, 1f)
      }
      else -> return bitmap
    }

    return Bitmap.createBitmap(bitmap, 0, 0, bitmap.width, bitmap.height, matrix, true)
  }
}
