package com.kala.memo.widget

import com.facebook.react.BaseReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.module.model.ReactModuleInfo
import com.facebook.react.module.model.ReactModuleInfoProvider

class KalaWidgetPackage : BaseReactPackage() {
  override fun getModule(name: String, reactContext: ReactApplicationContext): NativeModule? {
    return when (name) {
      "KalaWidget" -> KalaWidgetModule(reactContext)
      "KalaFaceDetector" -> KalaFaceDetectorModule(reactContext)
      "KalaExport" -> KalaExportModule(reactContext)
      else -> null
    }
  }

  override fun getReactModuleInfoProvider(): ReactModuleInfoProvider {
    return ReactModuleInfoProvider {
      mapOf(
        "KalaWidget" to ReactModuleInfo(
          "KalaWidget",
          KalaWidgetModule::class.java.name,
          false,
          false,
          false,
          false
        ),
        "KalaFaceDetector" to ReactModuleInfo(
          "KalaFaceDetector",
          KalaFaceDetectorModule::class.java.name,
          false,
          false,
          false,
          false
        ),
        "KalaExport" to ReactModuleInfo(
          "KalaExport",
          KalaExportModule::class.java.name,
          false,
          false,
          false,
          false
        )
      )
    }
  }
}
