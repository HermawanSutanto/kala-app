const fs = require('fs');
const path = require('path');
const {
  withAndroidManifest,
  withAppBuildGradle,
  withDangerousMod,
  withMainApplication,
  withStringsXml,
} = require('@expo/config-plugins');

function copyDirRecursive(srcDir, destDir) {
  if (!fs.existsSync(srcDir)) return;
  fs.mkdirSync(destDir, { recursive: true });
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const srcPath = path.join(srcDir, entry.name);
    const destPath = path.join(destDir, entry.name);
    if (entry.isDirectory()) {
      copyDirRecursive(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function ensureReceiver(application, receiverName, resourceXml) {
  const receivers = application.receiver || [];
  const exists = receivers.some(
    (r) => r.$ && r.$['android:name'] === receiverName
  );
  if (!exists) {
    receivers.push({
      $: {
        'android:name': receiverName,
        'android:exported': 'true',
      },
      'intent-filter': [
        {
          action: [
            {
              $: {
                'android:name': 'android.appwidget.action.APPWIDGET_UPDATE',
              },
            },
          ],
        },
      ],
      'meta-data': [
        {
          $: {
            'android:name': 'android.appwidget.provider',
            'android:resource': resourceXml,
          },
        },
      ],
    });
  }
  application.receiver = receivers;
}

function ensureString(stringsXml, name, value) {
  const list = stringsXml.resources.string || [];
  const existing = list.find((item) => item.$ && item.$.name === name);
  if (!existing) {
    list.push({ $: { name }, _: value });
  }
  stringsXml.resources.string = list;
}

module.exports = function withKalaAndroidWidget(config) {
  config = withDangerousMod(config, [
    'android',
    async (mod) => {
      const projectRoot = mod.modRequest.projectRoot;
      const platformRoot = mod.modRequest.platformProjectRoot;
      const templateRoot = path.join(projectRoot, 'plugins', 'android-widget');
      const mainSrc = path.join(platformRoot, 'app', 'src', 'main');

      copyDirRecursive(path.join(templateRoot, 'java'), path.join(mainSrc, 'java'));
      copyDirRecursive(path.join(templateRoot, 'res'), path.join(mainSrc, 'res'));

      const proguardPath = path.join(platformRoot, 'app', 'proguard-rules.pro');
      if (fs.existsSync(proguardPath)) {
        let proguard = fs.readFileSync(proguardPath, 'utf8');
        const rules = [
          '-keep class com.kala.memo.widget.** { *; }',
          '-keep class com.google.mlkit.vision.face.** { *; }',
        ];
        let changed = false;
        for (const rule of rules) {
          if (!proguard.includes(rule)) {
            proguard += `\n${rule}`;
            changed = true;
          }
        }
        if (changed) {
          fs.writeFileSync(proguardPath, `${proguard.trimEnd()}\n`);
        }
      }

      return mod;
    },
  ]);

  config = withAppBuildGradle(config, (mod) => {
    let contents = mod.modResults.contents;
    const deps = [
      'implementation("com.google.mlkit:face-detection:16.1.7")',
      'implementation("androidx.exifinterface:exifinterface:1.3.7")',
    ];
    for (const dep of deps) {
      if (!contents.includes(dep)) {
        contents = contents.replace(
          'implementation("com.facebook.react:react-android")',
          `implementation("com.facebook.react:react-android")\n    ${dep}`
        );
      }
    }
    mod.modResults.contents = contents;
    return mod;
  });

  config = withAndroidManifest(config, (mod) => {
    const app = mod.modResults.manifest.application?.[0];
    if (app) {
      ensureReceiver(app, '.widget.KalaWidgetProvider', '@xml/kala_widget_info');
      ensureReceiver(
        app,
        '.widget.KalaSmallWidgetProvider',
        '@xml/kala_widget_small_info'
      );
    }
    return mod;
  });

  config = withStringsXml(config, (mod) => {
    ensureString(
      mod.modResults,
      'kala_widget_description',
      'Lihat PAP terbaru, streak harian, dan countdown Space aktif (4x2).'
    );
    ensureString(
      mod.modResults,
      'kala_widget_small_description',
      'Lihat PAP terbaru & streak Space aktif dalam ukuran ringkas (2x2).'
    );
    return mod;
  });

  config = withMainApplication(config, (mod) => {
    let contents = mod.modResults.contents;
    if (!contents.includes('import com.kala.memo.widget.KalaWidgetPackage')) {
      contents = contents.replace(
        'import expo.modules.ExpoReactHostFactory',
        'import expo.modules.ExpoReactHostFactory\nimport com.kala.memo.widget.KalaWidgetPackage'
      );
    }
    if (!contents.includes('KalaWidgetPackage()')) {
      contents = contents.replace(
        'PackageList(this).packages.apply {',
        'PackageList(this).packages.apply {\n          add(KalaWidgetPackage())'
      );
    }
    mod.modResults.contents = contents;
    return mod;
  });

  return config;
};
