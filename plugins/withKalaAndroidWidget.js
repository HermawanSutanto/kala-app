const {
  withAndroidManifest,
  withMainApplication,
  withStringsXml,
} = require('@expo/config-plugins');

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
