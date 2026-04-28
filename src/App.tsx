import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { LandingPage } from './components/landing/LandingPage'
import { EditorPageV2 } from './components/editor-v2/EditorPageV2'
import { MultiEditorPage } from './components/editor-v2/MultiEditorPage'
import { HistoryPage } from './components/history/HistoryPage'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/history" element={<HistoryPage />} />
        <Route path="/editor" element={<EditorPageV2 />} />
        <Route path="/editor/multi" element={<MultiEditorPage />} />
      </Routes>
    </BrowserRouter>
  )
}
