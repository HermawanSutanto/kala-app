package com.kala.memo.widget

import android.content.ContentValues
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.RectF
import android.graphics.Shader
import android.graphics.Typeface
import android.graphics.pdf.PdfDocument
import android.net.Uri
import android.os.Build
import android.provider.MediaStore
import android.text.Layout
import android.text.StaticLayout
import android.text.TextPaint
import android.text.TextUtils
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.io.FileInputStream
import java.io.FileOutputStream
import java.util.concurrent.Executors
import kotlin.math.min

class KalaExportModule(private val reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {

  private val executor = Executors.newSingleThreadExecutor()

  override fun getName(): String = "KalaExport"

  private fun normalizePath(raw: String?): String? {
    if (raw.isNullOrBlank()) return null
    return if (raw.startsWith("file://")) {
      Uri.parse(raw).path ?: raw.removePrefix("file://")
    } else {
      raw
    }
  }

  private fun parseColorSafe(hex: String?, fallback: Int): Int {
    if (hex.isNullOrBlank()) return fallback
    return try {
      Color.parseColor(hex)
    } catch (_: Exception) {
      fallback
    }
  }

  private fun drawMultilineText(
    canvas: Canvas,
    text: String,
    x: Float,
    y: Float,
    maxWidth: Int,
    paint: TextPaint,
    maxLines: Int,
    align: Layout.Alignment = Layout.Alignment.ALIGN_NORMAL
  ) {
    if (text.isBlank() || maxWidth <= 0) return
    val layout = StaticLayout.Builder.obtain(text, 0, text.length, paint, maxWidth)
      .setAlignment(align)
      .setMaxLines(maxLines)
      .setEllipsize(TextUtils.TruncateAt.END)
      .build()
    canvas.save()
    canvas.translate(x, y)
    layout.draw(canvas)
    canvas.restore()
  }

  private fun savePngToMediaStore(sourceFile: File, displayName: String): Boolean {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) return false
    val resolver = reactContext.contentResolver
    val values = ContentValues().apply {
      put(MediaStore.MediaColumns.DISPLAY_NAME, displayName)
      put(MediaStore.MediaColumns.MIME_TYPE, "image/png")
      put(MediaStore.MediaColumns.RELATIVE_PATH, "Pictures/Kala")
      put(MediaStore.MediaColumns.IS_PENDING, 1)
    }
    val itemUri = resolver.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values) ?: return false
    return try {
      resolver.openOutputStream(itemUri)?.use { out ->
        FileInputStream(sourceFile).use { input ->
          input.copyTo(out)
        }
      } ?: throw IllegalStateException("Cannot open MediaStore output stream")

      values.clear()
      values.put(MediaStore.MediaColumns.IS_PENDING, 0)
      resolver.update(itemUri, values, null, null)
      true
    } catch (_: Exception) {
      try {
        resolver.delete(itemUri, null, null)
      } catch (_: Exception) {
        // Ignore cleanup failure
      }
      false
    }
  }

  @ReactMethod
  fun renderCollagePoster(payloadJson: String, saveToGallery: Boolean, promise: Promise) {
    executor.execute {
      val width = 1080
      val height = 1350
      val bitmap = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888)
      try {
        val json = JSONObject(payloadJson)
        val spaceName = json.optString("spaceName", "Kala")
        val monthLabel = json.optString("monthLabel", "")
        val accent = parseColorSafe(json.optString("accentColor"), Color.parseColor("#C85A4B"))
        val streakDays = json.optInt("streakDays", 0)
        val darkMode = json.optBoolean("darkMode", false)
        val photos = json.optJSONArray("photos") ?: JSONArray()

        val bgColor = if (darkMode) Color.parseColor("#141418") else Color.parseColor("#F8F7F5")
        val cardBg = if (darkMode) Color.parseColor("#1E1E24") else Color.parseColor("#FFFFFF")
        val cardBorder = if (darkMode) Color.parseColor("#2F2F38") else Color.parseColor("#E6E2DC")
        val ink = if (darkMode) Color.parseColor("#F5F5F7") else Color.parseColor("#1C1C1E")
        val mutedInk = if (darkMode) Color.parseColor("#A1A1AA") else Color.parseColor("#6E6E73")
        val slotEmptyBg = if (darkMode) Color.parseColor("#272730") else Color.parseColor("#EFECE6")

        val canvas = Canvas(bitmap)
        canvas.drawColor(bgColor)

        val outerPad = 48f
        val frameRect = RectF(outerPad, outerPad, width - outerPad, height - outerPad)
        val cardPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = cardBg }
        val borderPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
          color = cardBorder
          style = Paint.Style.STROKE
          strokeWidth = 2f
        }
        canvas.drawRoundRect(frameRect, 40f, 40f, cardPaint)
        canvas.drawRoundRect(frameRect, 40f, 40f, borderPaint)

        val titlePaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
          color = ink
          textSize = 46f
          typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
        }
        val monthPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
          color = accent
          textSize = 28f
          typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
        }
        canvas.drawText(spaceName, outerPad + 42f, outerPad + 84f, titlePaint)
        canvas.drawText(monthLabel, outerPad + 42f, outerPad + 124f, monthPaint)

        val badgeText = "Streak $streakDays hr"
        val badgeTextPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
          color = Color.WHITE
          textSize = 24f
          typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
        }
        val badgeTextW = badgeTextPaint.measureText(badgeText)
        val badgeRight = width - outerPad - 42f
        val badgeRect = RectF(
          badgeRight - badgeTextW - 44f,
          outerPad + 52f,
          badgeRight,
          outerPad + 104f
        )
        val badgeBgPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = accent }
        canvas.drawRoundRect(badgeRect, 999f, 999f, badgeBgPaint)
        canvas.drawText(badgeText, badgeRect.left + 22f, badgeRect.top + 35f, badgeTextPaint)

        val gridLeft = outerPad + 40f
        val gridTop = outerPad + 170f
        val gap = 22f
        val cols = 3
        val slotW = ((width - 2 * gridLeft - gap * (cols - 1)) / cols).toInt()
        val slotH = 445

        val scrimPaint = Paint(Paint.ANTI_ALIAS_FLAG)
        val dateTextPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
          color = Color.WHITE
          textSize = 22f
          typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
        }
        val emptyPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = slotEmptyBg }

        for (idx in 0 until 6) {
          val row = idx / cols
          val col = idx % cols
          val left = gridLeft + col * (slotW + gap)
          val top = gridTop + row * (slotH + gap)
          val slotRect = RectF(left, top, left + slotW, top + slotH)

          val item = if (idx < photos.length()) photos.optJSONObject(idx) else null
          val photoPath = normalizePath(item?.optString("path"))
          val focalX = (item?.optDouble("focalX", 0.5) ?: 0.5).toFloat()
          val focalY = (item?.optDouble("focalY", 0.5) ?: 0.5).toFloat()
          val dateLabel = item?.optString("dateLabel", "") ?: ""
          val special = item?.optBoolean("special", false) == true

          val slotBmp = KalaWidgetBitmapHelper.decodeSmartRoundedBitmap(
            path = photoPath,
            targetWidthPx = slotW,
            targetHeightPx = slotH,
            focalX = focalX,
            focalY = focalY,
            cornerRadiusPx = 24f
          )

          if (slotBmp != null) {
            canvas.drawBitmap(slotBmp, left, top, null)
            slotBmp.recycle()

            if (dateLabel.isNotBlank()) {
              scrimPaint.shader = LinearGradient(
                0f,
                top + slotH - 110f,
                0f,
                top + slotH,
                Color.TRANSPARENT,
                Color.argb(175, 0, 0, 0),
                Shader.TileMode.CLAMP
              )
              canvas.drawRoundRect(
                RectF(left, top + slotH - 110f, left + slotW, top + slotH),
                24f,
                24f,
                scrimPaint
              )
              val label = if (special) "$dateLabel ★" else dateLabel
              canvas.drawText(label, left + 16f, top + slotH - 18f, dateTextPaint)
            }
          } else {
            canvas.drawRoundRect(slotRect, 24f, 24f, emptyPaint)
          }
        }

        val footerPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
          color = mutedInk
          textSize = 23f
          typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
        }
        canvas.drawText(
          "Kala · Rekap Kalender Kenangan",
          gridLeft,
          height - outerPad - 46f,
          footerPaint
        )

        val outFile = File(reactContext.cacheDir, "kala-poster-${System.currentTimeMillis()}.png")
        FileOutputStream(outFile).use { fos ->
          bitmap.compress(Bitmap.CompressFormat.PNG, 100, fos)
        }

        val savedToMediaStore = if (saveToGallery) {
          savePngToMediaStore(outFile, outFile.name)
        } else {
          false
        }

        val result = Arguments.createMap().apply {
          putString("uri", Uri.fromFile(outFile).toString())
          putBoolean("savedToGallery", savedToMediaStore)
        }
        promise.resolve(result)
      } catch (e: Exception) {
        promise.reject("E_POSTER_EXPORT", e.message ?: "Failed to render poster", e)
      } finally {
        if (!bitmap.isRecycled) {
          bitmap.recycle()
        }
      }
    }
  }

  @ReactMethod
  fun renderPolaroidCard(payloadJson: String, saveToGallery: Boolean, promise: Promise) {
    executor.execute {
      val width = 1080
      val height = 1350
      val bitmap = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888)
      try {
        val json = JSONObject(payloadJson)
        val spaceName = json.optString("spaceName", "Kala")
        val dateLabel = json.optString("dateLabel", "")
        val locationName = json.optString("locationName", "")
        val caption = json.optString("caption", "PAP harian")
        val accent = parseColorSafe(json.optString("accentColor"), Color.parseColor("#C85A4B"))
        val photoPath = normalizePath(json.optString("path"))
        val focalX = json.optDouble("focalX", 0.5).toFloat()
        val focalY = json.optDouble("focalY", 0.5).toFloat()

        val canvas = Canvas(bitmap)
        canvas.drawColor(Color.parseColor("#F3EFE9"))

        val framePad = 60f
        val frameRect = RectF(framePad, framePad, width - framePad, height - framePad)
        val shadowPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.parseColor("#E3DDD4") }
        canvas.drawRoundRect(
          RectF(frameRect.left + 8f, frameRect.top + 12f, frameRect.right + 8f, frameRect.bottom + 12f),
          36f,
          36f,
          shadowPaint
        )
        val whitePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.WHITE }
        canvas.drawRoundRect(frameRect, 36f, 36f, whitePaint)

        val photoPad = framePad + 36f
        val photoW = (width - photoPad * 2).toInt()
        val photoH = 880
        val photoBmp = KalaWidgetBitmapHelper.decodeSmartRoundedBitmap(
          path = photoPath,
          targetWidthPx = photoW,
          targetHeightPx = photoH,
          focalX = focalX,
          focalY = focalY,
          cornerRadiusPx = 22f
        )
        if (photoBmp != null) {
          canvas.drawBitmap(photoBmp, photoPad, photoPad, null)
          photoBmp.recycle()
        } else {
          val emptyPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.parseColor("#E8E4DE") }
          canvas.drawRoundRect(
            RectF(photoPad, photoPad, photoPad + photoW, photoPad + photoH),
            22f,
            22f,
            emptyPaint
          )
        }

        val textTop = photoPad + photoH + 54f
        val datePaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
          color = accent
          textSize = 30f
          typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
        }
        val spacePaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
          color = Color.parseColor("#6E6E73")
          textSize = 26f
          typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
        }
        canvas.drawText(dateLabel, photoPad, textTop, datePaint)
        val spaceW = spacePaint.measureText(spaceName)
        canvas.drawText(spaceName, width - photoPad - spaceW, textTop, spacePaint)

        val captionPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
          color = Color.parseColor("#1C1C1E")
          textSize = 36f
          typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
        }
        drawMultilineText(
          canvas = canvas,
          text = caption,
          x = photoPad,
          y = textTop + 26f,
          maxWidth = photoW,
          paint = captionPaint,
          maxLines = 2
        )

        if (locationName.isNotBlank()) {
          val locPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.parseColor("#7A7A80")
            textSize = 24f
            typeface = Typeface.create(Typeface.DEFAULT, Typeface.NORMAL)
          }
          canvas.drawText("📍 $locationName", photoPad, height - framePad - 40f, locPaint)
        }

        val outFile = File(reactContext.cacheDir, "kala-card-${System.currentTimeMillis()}.png")
        FileOutputStream(outFile).use { fos ->
          bitmap.compress(Bitmap.CompressFormat.PNG, 100, fos)
        }

        val savedToMediaStore = if (saveToGallery) {
          savePngToMediaStore(outFile, outFile.name)
        } else {
          false
        }

        val result = Arguments.createMap().apply {
          putString("uri", Uri.fromFile(outFile).toString())
          putBoolean("savedToGallery", savedToMediaStore)
        }
        promise.resolve(result)
      } catch (e: Exception) {
        promise.reject("E_POLAROID_EXPORT", e.message ?: "Failed to render Polaroid card", e)
      } finally {
        if (!bitmap.isRecycled) {
          bitmap.recycle()
        }
      }
    }
  }

  @ReactMethod
  fun exportMonthlyPdf(payloadJson: String, promise: Promise) {
    executor.execute {
      val pdf = PdfDocument()
      try {
        val json = JSONObject(payloadJson)
        val spaceName = json.optString("spaceName", "Kala")
        val monthLabel = json.optString("monthLabel", "")
        val accent = parseColorSafe(json.optString("accentColor"), Color.parseColor("#C85A4B"))
        val streakDays = json.optInt("streakDays", 0)
        val photos = json.optJSONArray("photos") ?: JSONArray()

        val pageW = 595
        val pageH = 842
        val marginX = 30f
        val cols = 3
        val gapX = 12f
        val gapY = 14f
        val cardW = (pageW - marginX * 2f - gapX * (cols - 1)) / cols
        val cardsPerPage = 9
        val totalPhotos = min(18, photos.length())
        val pageCount = if (totalPhotos == 0) 1 else (totalPhotos + cardsPerPage - 1) / cardsPerPage

        val bgPaint = Paint().apply { color = Color.parseColor("#F8F7F5") }
        val cardBgPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.WHITE }
        val cardBorderPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
          color = Color.parseColor("#E5E5EA")
          style = Paint.Style.STROKE
          strokeWidth = 1f
        }
        val linePaint = Paint().apply {
          color = accent
          strokeWidth = 2f
        }
        val titlePaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
          color = Color.parseColor("#161618")
          textSize = 20f
          typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
        }
        val subPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
          color = Color.parseColor("#5E5E64")
          textSize = 11f
        }
        val badgePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = accent }
        val badgeTextPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
          color = Color.WHITE
          textSize = 10.5f
          typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
        }
        val datePaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
          color = accent
          textSize = 10f
          typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
        }
        val senderPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
          color = Color.parseColor("#6E6E73")
          textSize = 9.5f
        }
        val captionPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
          color = Color.parseColor("#3A3A3C")
          textSize = 9.5f
        }
        val emptyPhotoPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
          color = Color.parseColor("#EAEAE6")
        }

        for (pageIdx in 0 until pageCount) {
          val pageInfo = PdfDocument.PageInfo.Builder(pageW, pageH, pageIdx + 1).create()
          val page = pdf.startPage(pageInfo)
          val canvas = page.canvas
          canvas.drawRect(0f, 0f, pageW.toFloat(), pageH.toFloat(), bgPaint)

          val gridStartY: Float
          val cardH: Float
          if (pageIdx == 0) {
            canvas.drawText("$spaceName · $monthLabel", marginX, 46f, titlePaint)
            canvas.drawText(
              "Rekap Kalender Visual Kala · ${photos.length()} PAP tersimpan",
              marginX,
              64f,
              subPaint
            )

            val streakText = "Streak $streakDays hr"
            val stW = badgeTextPaint.measureText(streakText)
            val badgeRect = RectF(pageW - marginX - stW - 22f, 30f, pageW - marginX, 54f)
            canvas.drawRoundRect(badgeRect, 999f, 999f, badgePaint)
            canvas.drawText(streakText, badgeRect.left + 11f, badgeRect.top + 16f, badgeTextPaint)
            canvas.drawLine(marginX, 78f, pageW - marginX, 78f, linePaint)

            gridStartY = 94f
            cardH = 226f
          } else {
            canvas.drawText("$spaceName · $monthLabel (Lanjutan)", marginX, 34f, subPaint)
            gridStartY = 48f
            cardH = 242f
          }

          if (totalPhotos == 0 && pageIdx == 0) {
            canvas.drawText("Belum ada PAP tersimpan di bulan ini.", marginX, gridStartY + 24f, subPaint)
          } else {
            val start = pageIdx * cardsPerPage
            val end = min(totalPhotos, start + cardsPerPage)
            for (i in start until end) {
              val localIdx = i - start
              val row = localIdx / cols
              val col = localIdx % cols
              val left = marginX + col * (cardW + gapX)
              val top = gridStartY + row * (cardH + gapY)
              val cardRect = RectF(left, top, left + cardW, top + cardH)

              canvas.drawRoundRect(cardRect, 12f, 12f, cardBgPaint)
              canvas.drawRoundRect(cardRect, 12f, 12f, cardBorderPaint)

              val item = photos.optJSONObject(i) ?: continue
              val path = normalizePath(item.optString("path"))
              val focalX = item.optDouble("focalX", 0.5).toFloat()
              val focalY = item.optDouble("focalY", 0.5).toFloat()
              val dateLabel = item.optString("dateLabel", "")
              val senderName = item.optString("senderName", "")
              val caption = item.optString("caption", "PAP harian")
              val special = item.optBoolean("special", false)

              val photoH = cardH - 64f
              val photoRect = RectF(left + 1f, top + 1f, left + cardW - 1f, top + photoH)
              val bmp = KalaWidgetBitmapHelper.decodeSmartRoundedBitmap(
                path = path,
                targetWidthPx = 336,
                targetHeightPx = 320,
                focalX = focalX,
                focalY = focalY,
                cornerRadiusPx = 20f
              )
              if (bmp != null) {
                canvas.drawBitmap(bmp, null, photoRect, null)
                bmp.recycle()
              } else {
                canvas.drawRoundRect(photoRect, 10f, 10f, emptyPhotoPaint)
              }

              val metaY = top + photoH + 17f
              val dLabel = if (special) "$dateLabel ★" else dateLabel
              canvas.drawText(dLabel, left + 9f, metaY, datePaint)

              val shortSender = if (senderName.length > 14) "${senderName.take(13)}…" else senderName
              val sW = senderPaint.measureText(shortSender)
              canvas.drawText(shortSender, left + cardW - 9f - sW, metaY, senderPaint)

              drawMultilineText(
                canvas = canvas,
                text = caption,
                x = left + 9f,
                y = metaY + 6f,
                maxWidth = (cardW - 18f).toInt(),
                paint = captionPaint,
                maxLines = 2
              )
            }
          }

          pdf.finishPage(page)
        }

        val outFile = File(reactContext.cacheDir, "kala-rekap-${System.currentTimeMillis()}.pdf")
        FileOutputStream(outFile).use { fos ->
          pdf.writeTo(fos)
        }
        promise.resolve(Uri.fromFile(outFile).toString())
      } catch (e: Exception) {
        promise.reject("E_PDF_EXPORT", e.message ?: "Failed to export PDF", e)
      } finally {
        pdf.close()
      }
    }
  }
}
