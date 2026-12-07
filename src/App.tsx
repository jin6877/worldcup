import { Header } from './components/Header'
import { EditorPage } from './components/Editor'
import { Home } from './components/Home'
import { MinePage } from './components/Mine'
import { RankPage } from './components/Rank'
import { TournamentPage } from './components/Tournament'
import { useRoute } from './lib'

export default function App() {
  const route = useRoute()
  // 대결 화면은 고정 오버레이라 머리말을 덮는다 (하단 120px 는 광고 배너 자리)
  return (
    <>
      <Header />
      {route.view === 'home' && <Home />}
      {route.view === 'detail' && <TournamentPage key={route.t} sn={route.t} />}
      {route.view === 'rank' && <RankPage key={route.t} sn={route.t} />}
      {route.view === 'new' && <EditorPage key="new" />}
      {route.view === 'edit' && <EditorPage key={`e${route.t}`} sn={route.t} />}
      {route.view === 'mine' && <MinePage />}
    </>
  )
}
