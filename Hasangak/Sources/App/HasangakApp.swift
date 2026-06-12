import SwiftUI

@main
struct HasangakApp: App {
    @StateObject private var store = AppStore()
    @StateObject private var router = Router()

    var body: some Scene {
        WindowGroup {
            RootView()
                .environmentObject(store)
                .environmentObject(router)
                .task { store.bootstrap() }
        }
    }
}
