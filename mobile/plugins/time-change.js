const { withAndroidManifest, withDangerousMod } = require("expo/config-plugins");
const fs = require("node:fs/promises");
const path = require("node:path");
// Expo's boot receiver restores schedules, but SDK 58 does not listen for
// clock/timezone changes. Reuse its pinned scheduler when those broadcasts arrive.
module.exports = function withTimeChange(config) {
  const packageName = config.android.package;
  config = withAndroidManifest(config, (mod) => {
    const app = mod.modResults.manifest.application[0];
    app.receiver = (app.receiver || []).filter(r => !r.$["android:name"].endsWith(".SehatTimeChangeReceiver"));
    app.receiver.push({$:{"android:name":`${packageName}.SehatTimeChangeReceiver`,"android:exported":"false","android:enabled":"true"},"intent-filter":[{action:[{$:{"android:name":"android.intent.action.TIMEZONE_CHANGED"}},{$:{"android:name":"android.intent.action.TIME_SET"}}]}]});
    return mod;
  });
  return withDangerousMod(config,["android",async mod=>{
    const directory=path.join(mod.modRequest.platformProjectRoot,"app/src/main/java",...packageName.split("."));
    await fs.mkdir(directory,{recursive:true});
    await fs.writeFile(path.join(directory,"SehatTimeChangeReceiver.kt"),`package ${packageName}
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import expo.modules.notifications.service.delegates.ExpoSchedulingDelegate
import kotlin.concurrent.thread
class SehatTimeChangeReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent?) {
    if (intent?.action != Intent.ACTION_TIMEZONE_CHANGED && intent?.action != Intent.ACTION_TIME_CHANGED) return
    val pending = goAsync()
    thread { try { ExpoSchedulingDelegate(context).setupScheduledNotifications() } finally { pending.finish() } }
  }
}
`);
    return mod;
  }]);
};
