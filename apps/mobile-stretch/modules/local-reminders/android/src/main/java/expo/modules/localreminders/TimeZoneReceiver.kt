package expo.modules.localreminders

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.util.Log
import expo.modules.notifications.notifications.model.NotificationRequest
import expo.modules.notifications.notifications.triggers.DateTrigger
import expo.modules.notifications.service.NotificationsService
import expo.modules.notifications.service.delegates.SharedPreferencesNotificationsStore
import java.text.SimpleDateFormat
import java.util.Locale
import java.util.TimeZone
import kotlin.concurrent.thread

/**
 * Keeps reminders at their time on the clock after a flight, also while the app is
 * closed. An alarm on Android is a moment, so 9:00 in one place comes at 6:00 in
 * another. Reminders that carry `clock` in their data are planned again.
 */
class TimeZoneReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    if (intent.action != Intent.ACTION_TIMEZONE_CHANGED) return

    // The process can still hold the old time zone.
    val zone = intent.getStringExtra("time-zone")?.let { TimeZone.getTimeZone(it) } ?: TimeZone.getDefault()
    val pending = goAsync()

    thread {
      try {
        SharedPreferencesNotificationsStore(context).allNotificationRequests.forEach { move(context, it, zone) }
      } catch (error: Exception) {
        // The app plans them again when it opens.
        Log.w("Stretch", "Reminders stayed in the old time zone", error)
      } finally {
        pending.finish()
      }
    }
  }

  private fun move(context: Context, request: NotificationRequest, zone: TimeZone) {
    val trigger = request.trigger as? DateTrigger ?: return
    val clock = request.content.body?.optString("clock").orEmpty()
    if (clock.isEmpty()) return

    val format = SimpleDateFormat("yyyy-MM-dd'T'HH:mm", Locale.US).apply { timeZone = zone }
    val time = format.parse(clock)?.time ?: return

    if (time <= System.currentTimeMillis()) {
      // That hour has passed here, so today's is left out.
      NotificationsService.removeScheduledNotification(context, request.identifier)
    } else if (time != trigger.timestamp) {
      NotificationsService.schedule(
        context,
        NotificationRequest(request.identifier, request.content, DateTrigger(trigger.channelId, time))
      )
    }
  }
}
