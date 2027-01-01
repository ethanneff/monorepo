import ExpoModulesCore
import UserNotifications

struct ClockReminder: Record {
  @Field var id: String = ""
  @Field var title: String = ""
  @Field var body: String = ""
  @Field var data: [String: Any] = [:]
  @Field var year: Int = 0
  @Field var month: Int = 0
  @Field var day: Int = 0
  @Field var hour: Int = 0
  @Field var minute: Int = 0
}

/// Sets a reminder for a day and time on the phone's clock, wherever the phone is
/// by then. expo-notifications 58 gives its calendar triggers a calendar, which
/// holds the time zone of the moment: after a flight, 9:00 comes at 1:00. Without
/// one, iOS reads the time in the zone the phone is in.
public class LocalRemindersModule: Module {
  public func definition() -> ModuleDefinition {
    Name("LocalReminders")

    AsyncFunction("setOnClockAsync") { (reminder: ClockReminder) in
      let content = UNMutableNotificationContent()
      content.title = reminder.title
      content.body = reminder.body
      content.userInfo = reminder.data

      let time = DateComponents(
        year: reminder.year,
        month: reminder.month,
        day: reminder.day,
        hour: reminder.hour,
        minute: reminder.minute
      )
      let trigger = UNCalendarNotificationTrigger(dateMatching: time, repeats: false)

      try await UNUserNotificationCenter.current().add(
        UNNotificationRequest(identifier: reminder.id, content: content, trigger: trigger)
      )
    }
  }
}
