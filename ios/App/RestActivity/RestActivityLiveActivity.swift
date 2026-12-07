import ActivityKit
import SwiftUI
import WidgetKit

/// Palette from DESIGN.md: graphite surfaces with a green tint, lime for
/// progress and the primary state, tabular numerals for the countdown.
private enum Serie {
    static let surface = Color(red: 0x1B / 255, green: 0x1F / 255, blue: 0x1A / 255)
    static let restPanel = Color(red: 0x25 / 255, green: 0x2E / 255, blue: 0x1D / 255)
    static let text = Color(red: 0xF2 / 255, green: 0xF4 / 255, blue: 0xEE / 255)
    static let muted = Color(red: 0xAE / 255, green: 0xB6 / 255, blue: 0xA7 / 255)
    static let lime = Color(red: 0xCD / 255, green: 0xF2 / 255, blue: 0x64 / 255)

    /// SF Pro condensed stands in for Barlow Condensed, which ships only as
    /// web fonts in this project.
    static func display(_ size: CGFloat, _ weight: Font.Weight = .bold) -> Font {
        .system(size: size, weight: weight).width(.condensed)
    }

    static func label(_ size: CGFloat = 13) -> Font {
        .system(size: size, weight: .semibold)
    }
}

private typealias RestState = RestActivityAttributes.ContentState

private extension RestState {
    var interval: ClosedRange<Date> { min(startedAt, endsAt)...endsAt }
}

struct RestLiveActivity: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: RestActivityAttributes.self) { context in
            LockScreenView(state: context.state, finished: context.isStale)
                .activityBackgroundTint(Serie.surface)
                .activitySystemActionForegroundColor(Serie.lime)
        } dynamicIsland: { context in
            let state = context.state, finished = context.isStale
            return DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    VStack(alignment: .leading, spacing: 2) {
                        Label {
                            Text(finished ? "Recupero finito" : "Recupero")
                        } icon: {
                            Image(systemName: "timer")
                        }
                        .font(Serie.label(12))
                        .foregroundStyle(Serie.lime)
                        Text(state.exercise)
                            .font(Serie.display(22, .semibold))
                            .foregroundStyle(Serie.text)
                            .lineLimit(1)
                    }
                    .padding(.leading, 4)
                }
                DynamicIslandExpandedRegion(.trailing) {
                    Countdown(state: state, finished: finished, size: 40)
                        .frame(maxWidth: 110, alignment: .trailing)
                        .padding(.trailing, 4)
                }
                DynamicIslandExpandedRegion(.bottom) {
                    VStack(alignment: .leading, spacing: 8) {
                        RestBar(state: state, finished: finished)
                        HStack {
                            Text(state.detail)
                            Spacer(minLength: 8)
                            if let next = state.next { Text(next).lineLimit(1) }
                        }
                        .font(Serie.label(12))
                        .foregroundStyle(Serie.muted)
                    }
                    .padding(.horizontal, 4)
                    .padding(.top, 4)
                }
            } compactLeading: {
                Image(systemName: "timer")
                    .foregroundStyle(Serie.lime)
            } compactTrailing: {
                if finished {
                    Text("Via")
                        .font(Serie.label())
                        .foregroundStyle(Serie.lime)
                } else {
                    Text(timerInterval: state.interval, countsDown: true)
                        .monospacedDigit()
                        .font(Serie.label())
                        .foregroundStyle(Serie.lime)
                        .multilineTextAlignment(.trailing)
                        .frame(width: 44)
                }
            } minimal: {
                if finished {
                    Image(systemName: "checkmark")
                        .foregroundStyle(Serie.lime)
                } else {
                    ProgressView(timerInterval: state.interval, countsDown: true) {
                        EmptyView()
                    } currentValueLabel: {
                        Image(systemName: "timer")
                    }
                    .progressViewStyle(.circular)
                    .tint(Serie.lime)
                    .foregroundStyle(Serie.lime)
                }
            }
            .keylineTint(Serie.lime)
        }
    }
}

private struct LockScreenView: View {
    let state: RestState
    let finished: Bool

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack(alignment: .firstTextBaseline) {
                Label {
                    Text(finished ? "Recupero finito" : "Recupero")
                } icon: {
                    Image(systemName: "timer")
                }
                .font(Serie.label())
                .foregroundStyle(finished ? Serie.lime : Serie.muted)
                Spacer()
                (Text("serie").foregroundColor(Serie.text) + Text(".").foregroundColor(Serie.lime))
                    .font(Serie.display(20))
            }
            HStack(alignment: .lastTextBaseline, spacing: 12) {
                Countdown(state: state, finished: finished, size: 56)
                Spacer(minLength: 4)
                VStack(alignment: .trailing, spacing: 2) {
                    Text(state.exercise)
                        .font(Serie.display(22, .semibold))
                        .foregroundStyle(Serie.text)
                        .lineLimit(1)
                    Text(state.detail)
                        .font(Serie.label(12))
                        .foregroundStyle(Serie.muted)
                        .lineLimit(1)
                }
            }
            RestBar(state: state, finished: finished)
            if let next = state.next {
                Text(next)
                    .font(Serie.label(12))
                    .foregroundStyle(Serie.muted)
                    .lineLimit(1)
            }
        }
        .padding(18)
    }
}

private struct Countdown: View {
    let state: RestState
    let finished: Bool
    let size: CGFloat

    var body: some View {
        Group {
            if finished {
                Text("Si riparte").foregroundStyle(Serie.lime)
            } else {
                Text(timerInterval: state.interval, countsDown: true)
                    .monospacedDigit()
                    .foregroundStyle(Serie.text)
            }
        }
        .font(Serie.display(finished ? size * 0.7 : size))
        .lineLimit(1)
        .minimumScaleFactor(0.6)
    }
}

/// Lime fill that drains as the rest runs out, on the rest-panel track.
private struct RestBar: View {
    let state: RestState
    let finished: Bool

    var body: some View {
        Group {
            if finished {
                Capsule().fill(Serie.lime).frame(height: 6)
            } else {
                ProgressView(timerInterval: state.interval, countsDown: true) {
                    EmptyView()
                } currentValueLabel: {
                    EmptyView()
                }
                .progressViewStyle(.linear)
                .tint(Serie.lime)
                .background(Capsule().fill(Serie.restPanel))
            }
        }
        .accessibilityHidden(true)
    }
}
