import ActivityKit
import Foundation

/// Shared by the app (which starts and updates the activity) and the widget
/// extension (which draws it on the Lock Screen and in the Dynamic Island).
@available(iOS 16.1, *)
struct RestActivityAttributes: ActivityAttributes {
    struct ContentState: Codable, Hashable {
        var startedAt: Date
        var endsAt: Date
        /// Exercise of the set just confirmed, e.g. "Squat".
        var exercise: String
        /// e.g. "Serie 2 di 4 completata".
        var detail: String
        /// e.g. "Poi: serie 3" or "Poi: Panca piana". Nil after the last set.
        var next: String?
    }

    var sessionId: String
}
