import Capacitor
import UIKit

/// Registers Serie's own native plugins, which live in the app target
/// rather than in an npm package.
class SerieBridgeViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(RestActivityPlugin())
        bridge?.registerPluginInstance(WorkoutScanPlugin())
    }
}
