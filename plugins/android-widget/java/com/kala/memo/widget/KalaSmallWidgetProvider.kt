package com.kala.memo.widget

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.widget.RemoteViews
import com.kala.memo.MainActivity
import com.kala.memo.R
import org.json.JSONObject
import java.io.File

class KalaSmallWidgetProvider : AppWidgetProvider() {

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
      val views = RemoteViews(context.packageName, R.layout.kala_widget_small_layout)

      var spaceId = ""
      var spaceName = "Kala"
      var senderName = "Kamu"
      var streakText = "Streak 0 hr"
      var photoPath: String? = null
      var latestDateKey = ""
      var focalX = 0.5f
      var focalY = 0.5f

      try {
        val snapshotFile = File(context.filesDir, SNAPSHOT_FILE)
        if (snapshotFile.exists()) {
          val json = JSONObject(snapshotFile.readText())
          spaceId = json.optString("spaceId", "")
          spaceName = json.optString("spaceName", "Kala").ifBlank { "Kala" }
          senderName = json.optString("latestSender", "Kamu").ifBlank { "Kamu" }
          val streakDays = json.optInt("streakDays", 0)
          streakText = "Streak $streakDays hr"
          val rawUri = json.optString("latestPhotoUri", "")
          if (rawUri.isNotBlank()) {
            photoPath = rawUri.removePrefix("file://")
          }
          latestDateKey = json.optString("latestDateKey", "")
          focalX = json.optDouble("latestFocalX", 0.5).toFloat()
          focalY = json.optDouble("latestFocalY", 0.5).toFloat()
        }
      } catch (_: Exception) {
        // Keep safe defaults
      }

      views.setTextViewText(R.id.small_widget_space, spaceName)
      views.setTextViewText(R.id.small_widget_sender, senderName)
      views.setTextViewText(R.id.small_widget_streak, streakText)

      val bitmap = KalaWidgetBitmapHelper.decodeSmartRoundedBitmap(
        path = photoPath,
        targetWidthPx = 360,
        targetHeightPx = 360,
        focalX = focalX,
        focalY = focalY,
        cornerRadiusPx = 42f
      )
      if (bitmap != null) {
        views.setImageViewBitmap(R.id.small_widget_photo, bitmap)
      } else {
        views.setImageViewResource(R.id.small_widget_photo, R.mipmap.ic_launcher)
      }

      val openUrl = if (latestDateKey.isNotBlank()) {
        "kala:///?action=open-photo&dateKey=${Uri.encode(latestDateKey)}&spaceId=${Uri.encode(spaceId)}"
      } else {
        "kala:///"
      }
      val launchIntent = Intent(Intent.ACTION_VIEW, Uri.parse(openUrl), context, MainActivity::class.java).apply {
        flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
      }
      val pendingIntent = PendingIntent.getActivity(
        context,
        appWidgetId + 10000,
        launchIntent,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
      )
      views.setOnClickPendingIntent(R.id.small_widget_root, pendingIntent)

      appWidgetManager.updateAppWidget(appWidgetId, views)
    }
  }
}
