package com.kala.memo.widget

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.widget.RemoteViews
import com.kala.memo.MainActivity
import com.kala.memo.R
import org.json.JSONObject
import java.io.File

class KalaWidgetProvider : AppWidgetProvider() {

  override fun onUpdate(
    context: Context,
    appWidgetManager: AppWidgetManager,
    appWidgetIds: IntArray
  ) {
    for (appWidgetId in appWidgetIds) {
      updateWidget(context, appWidgetManager, appWidgetId)
    }
  }

  companion object {
    private const val SNAPSHOT_FILE = "widget-snapshot.json"

    fun updateWidget(
      context: Context,
      appWidgetManager: AppWidgetManager,
      appWidgetId: Int
    ) {
      val views = RemoteViews(context.packageName, R.layout.kala_widget_layout)

      var spaceName = "Kala"
      var caption = "Buka Kala untuk kirim Daily PAP hari ini"
      var streakText = "0 hr"
      var countdownText = "Streak aktif"
      var photoPath: String? = null
      var accentColor = "#C85A4B"
      var focalX = 0.5f
      var focalY = 0.5f

      try {
        val snapshotFile = File(context.filesDir, SNAPSHOT_FILE)
        if (snapshotFile.exists()) {
          val json = JSONObject(snapshotFile.readText())
          spaceName = json.optString("spaceName", "Kala").ifBlank { "Kala" }
          caption = json.optString("latestCaption", caption).ifBlank { caption }
          val streakDays = json.optInt("streakDays", 0)
          streakText = "$streakDays hr"

          val nextTitle = json.optString("nextDateTitle", "")
          val nextDays = if (json.isNull("nextDateDaysLeft")) -1 else json.optInt("nextDateDaysLeft", -1)
          countdownText = if (nextTitle.isNotBlank() && nextDays >= 0) {
            "$nextTitle · H-$nextDays"
          } else {
            "Streak $streakText"
          }

          val rawUri = json.optString("latestPhotoUri", "")
          if (rawUri.isNotBlank()) {
            photoPath = rawUri.removePrefix("file://")
          }
          accentColor = json.optString("accentColor", accentColor)
          focalX = json.optDouble("latestFocalX", 0.5).toFloat()
          focalY = json.optDouble("latestFocalY", 0.5).toFloat()
        }
      } catch (_: Exception) {
        // Keep safe defaults if snapshot cannot be parsed
      }

      views.setTextViewText(R.id.widget_space_name, spaceName)
      views.setTextViewText(R.id.widget_caption, caption)
      views.setTextViewText(R.id.widget_streak, streakText)
      views.setTextViewText(R.id.widget_countdown, countdownText)

      try {
        views.setInt(R.id.widget_accent_dot, "setColorFilter", Color.parseColor(accentColor))
      } catch (_: Exception) {
        // Ignore invalid hex
      }

      val bitmap = KalaWidgetBitmapHelper.decodeSmartRoundedBitmap(
        path = photoPath,
        targetWidthPx = 240,
        targetHeightPx = 240,
        focalX = focalX,
        focalY = focalY,
        cornerRadiusPx = 28f
      )
      if (bitmap != null) {
        views.setImageViewBitmap(R.id.widget_photo, bitmap)
      } else {
        views.setImageViewResource(R.id.widget_photo, R.mipmap.ic_launcher)
      }

      val launchIntent = Intent(context, MainActivity::class.java).apply {
        flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
      }
      val pendingIntent = PendingIntent.getActivity(
        context,
        appWidgetId,
        launchIntent,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
      )
      views.setOnClickPendingIntent(R.id.widget_root, pendingIntent)

      appWidgetManager.updateAppWidget(appWidgetId, views)
    }
  }
}
