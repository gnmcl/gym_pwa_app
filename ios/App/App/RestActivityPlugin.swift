import ActivityKit
import Capacitor
import Foundation

/// Bridges the web rest timer to an iOS Live Activity.
/// The web app stays the source of truth: it calls `show` whenever the rest
/// changes and `end` when it is skipped, finished or the session closes.
@objc(RestActivityPlugin)
public class RestActivityPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "RestActivityPlugin"
    public let jsName = "RestActivity"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "show", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "end", returnType: CAPPluginReturnPromise),
    ]

    @objc func show(_ call: CAPPluginCall) {
        guard #available(iOS 16.2, *) else {
            call.resolve(["shown": false])
            return
        }
        guard let sessionId = call.getString("sessionId"),
              let startedAt = call.getDouble("startedAt"),
              let endsAt = call.getDouble("endsAt"),
              let exercise = call.getString("exercise"),
              let detail = call.getString("detail"),
              endsAt > startedAt
        else {
            call.reject("Dati del recupero non validi.")
            return
        }
        let state = RestActivityAttributes.ContentState(
            startedAt: Date(timeIntervalSince1970: startedAt / 1000),
            endsAt: Date(timeIntervalSince1970: endsAt / 1000),
            exercise: exercise,
            detail: detail,
            next: call.getString("next")
        )
        // Past staleDate the widget switches to its "recupero finito" look,
        // even if the app is suspended and cannot send an update.
        let content = ActivityContent(state: state, staleDate: state.endsAt)
        Task {
            let running = Activity<RestActivityAttributes>.activities
            if let current = running.first(where: { $0.attributes.sessionId == sessionId }) {
                await current.update(content)
                for other in running where other.id != current.id {
                    await other.end(nil, dismissalPolicy: .immediate)
                }
                call.resolve(["shown": true])
                return
            }
            for other in running {
                await other.end(nil, dismissalPolicy: .immediate)
            }
            guard ActivityAuthorizationInfo().areActivitiesEnabled else {
                call.resolve(["shown": false])
                return
            }
            do {
                _ = try Activity.request(
                    attributes: RestActivityAttributes(sessionId: sessionId),
                    content: content,
                    pushType: nil
                )
                call.resolve(["shown": true])
            } catch {
                call.reject("Live Activity non disponibile.", nil, error)
            }
        }
    }

    @objc func end(_ call: CAPPluginCall) {
        guard #available(iOS 16.2, *) else {
            call.resolve()
            return
        }
        Task {
            for activity in Activity<RestActivityAttributes>.activities {
                await activity.end(nil, dismissalPolicy: .immediate)
            }
            call.resolve()
        }
    }
}
