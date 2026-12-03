package com.kala.memo.widget

import android.appwidget.AppWidgetManager
import android.content.ComponentName
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

class KalaWidgetModule(private val reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {

  override fun getName(): String = "KalaWidget"

  @ReactMethod
  fun refreshAllWidgets() {
    val context = reactContext.applicationContext
    val manager = AppWidgetManager.getInstance(context)

    val mediumIds = manager.getAppWidgetIds(
      ComponentName(context, KalaWidgetProvider::class.java)
    )
    for (id in mediumIds) {
      KalaWidgetProvider.updateWidget(context, manager, id)
    }

    val smallIds = manager.getAppWidgetIds(
      ComponentName(context, KalaSmallWidgetProvider::class.java)
    )
    for (id in smallIds) {
      KalaSmallWidgetProvider.updateWidget(context, manager, id)
    }
  }
}
