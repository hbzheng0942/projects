import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { LandingPage } from './components/landing/LandingPage'
import { EditorPageV2 } from './components/editor-v2/EditorPageV2'
import { MultiEditorPage } from './components/editor-v2/MultiEditorPage'
import { HistoryPage } from './components/history/HistoryPage'
import { AuthProvider } from './lib/auth/AuthProvider'
import { dropLegacyIndexedDB } from './lib/migrations/dropLegacyIndexedDB'
import { AuthGateModal } from './components/auth/AuthGateModal'
import { UpgradeModal } from './components/auth/UpgradeModal'
import { BillingPage } from './components/account/BillingPage'
import { BillingReturnPage } from './components/account/BillingReturnPage'
import { StyleLabReviewPage } from './components/style-lab/StyleLabReviewPage'

dropLegacyIndexedDB()

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/account/billing" element={<BillingPage />} />
          <Route path="/billing/return" element={<BillingReturnPage />} />
          <Route path="/editor" element={<EditorPageV2 />} />
          <Route path="/editor/multi" element={<MultiEditorPage />} />
          <Route path="/style-lab-review" element={<StyleLabReviewPage />} />
        </Routes>
        <AuthGateModal />
        <UpgradeModal />
      </BrowserRouter>
    </AuthProvider>
  )
}
