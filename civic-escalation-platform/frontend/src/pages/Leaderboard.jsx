import { useState, useEffect } from 'react'
import { useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'

export default function Leaderboard() {
  const { user, isAuthenticated } = useSelector(s => s.auth)
  const navigate = useNavigate()

  const [tab, setTab]                 = useState('global')
  const [leaderboard, setLeaderboard] = useState([])
  const [myStats, setMyStats]         = useState(null)
  const [myEntry, setMyEntry]         = useState(null)
  const [myRank, setMyRank]           = useState(null)
  const [loading, setLoading]         = useState(true)

  useEffect(() => {
    fetchData()
  }, [isAuthenticated])

  async function fetchData() {
    setLoading(true)
    try {
      if (isAuthenticated) {
        const [lbRes, meRes] = await Promise.all([
          api.get('/leaderboard/'),       // ✅ fixed — was '/api/leaderboard/'
          api.get('/leaderboard/me/'),    // ✅ fixed — was '/api/leaderboard/me/'
        ])
        setLeaderboard(lbRes.data.leaderboard || [])
        setMyEntry(lbRes.data.my_entry)
        setMyRank(lbRes.data.my_rank)
        setMyStats(meRes.data)
      } else {
        const res = await api.get('/leaderboard/public/')  // ✅ fixed — was '/api/leaderboard/public/'
        setLeaderboard(res.data.leaderboard || [])
      }
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  const isMe = (entry) => user && entry.full_name === user.full_name

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg, #0f172a)', color: '#e2e8f0', fontFamily: 'Outfit, sans-serif' }}>

      {/* Header */}
      <div style={{ background: 'linear-gradient(135deg, #0ea5e920, #8b5cf620)', borderBottom: '1px solid #1e293b', padding: '32px 24px 24px' }}>
        <div style={{ maxWidth: 800, margin: '0 auto' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
            <span style={{ fontSize: 32 }}>🏆</span>
            <div>
              <h1 style={{ fontSize: 26, fontWeight: 600, margin: 0, color: '#f1f5f9' }}>Leaderboard</h1>
              <p style={{ margin: 0, fontSize: 14, color: '#94a3b8' }}>Top citizens making their city better</p>
            </div>
          </div>

          {/* My rank pill */}
          {myRank && (
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, marginTop: 12,
              background: '#1e293b', border: '1px solid #0ea5e940', borderRadius: 24, padding: '6px 16px' }}>
              <span style={{ fontSize: 13, color: '#94a3b8' }}>Your rank</span>
              <span style={{ fontSize: 15, fontWeight: 600, color: '#0ea5e9' }}>#{myRank}</span>
              <span style={{ fontSize: 13, color: '#94a3b8' }}>·</span>
              <span style={{ fontSize: 13, color: '#fbbf24' }}>⚡ {myStats?.total_points ?? 0} pts</span>
            </div>
          )}

          {!isAuthenticated && (
            <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: 13, color: '#94a3b8' }}>Showing top 10 preview</span>
              <button onClick={() => navigate('/login')}
                style={{ fontSize: 13, background: '#0ea5e9', color: '#fff', border: 'none',
                  borderRadius: 8, padding: '5px 14px', cursor: 'pointer' }}>
                Login to see your rank →
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Tabs */}
      {isAuthenticated && (
        <div style={{ maxWidth: 800, margin: '0 auto', padding: '0 24px' }}>
          <div style={{ display: 'flex', gap: 4, borderBottom: '1px solid #1e293b', marginTop: 20 }}>
            {[['global', '🌍 Global'], ['me', '👤 My Stats']].map(([key, label]) => (
              <button key={key} onClick={() => setTab(key)}
                style={{
                  background: 'none', border: 'none',
                  borderBottom: tab === key ? '2px solid #0ea5e9' : '2px solid transparent',
                  color: tab === key ? '#0ea5e9' : '#64748b',
                  padding: '10px 18px', cursor: 'pointer',
                  fontSize: 14, fontWeight: 500, fontFamily: 'inherit'
                }}>
                {label}
              </button>
            ))}
          </div>
        </div>
      )}

      <div style={{ maxWidth: 800, margin: '0 auto', padding: '24px' }}>
        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {[...Array(5)].map((_, i) => (
              <div key={i} style={{
                height: 72, background: '#1e293b', borderRadius: 12,
                animation: 'pulse 1.5s infinite'
              }} />
            ))}
          </div>
        ) : tab === 'global' ? (
          <GlobalTab
            leaderboard={leaderboard}
            isMe={isMe}
            myEntry={myEntry}
            myRank={myRank}
            isAuthenticated={isAuthenticated}
            navigate={navigate}
          />
        ) : (
          <MyStatsTab myStats={myStats} myRank={myRank} />
        )}
      </div>

      <style>{`
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:.5} }
      `}</style>
    </div>
  )
}


function GlobalTab({ leaderboard, isMe, myEntry, myRank, isAuthenticated, navigate }) {
  const RANK_COLORS = ['#FFD700', '#C0C0C0', '#CD7F32']

  return (
    <div>
      {/* Top 3 podium */}
      {leaderboard.length >= 3 && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, marginBottom: 28 }}>
          {[leaderboard[1], leaderboard[0], leaderboard[2]].map((entry, visualIdx) => {
            const actualRank = visualIdx === 0 ? 2 : visualIdx === 1 ? 1 : 3
            const sizes = [88, 100, 88]
            const color = RANK_COLORS[actualRank - 1]
            return (
              <div key={entry.rank} style={{
                textAlign: 'center', display: 'flex', flexDirection: 'column',
                alignItems: 'center', justifyContent: 'flex-end',
                gap: 8, paddingBottom: visualIdx === 1 ? 0 : 16
              }}>
                <div style={{
                  width: sizes[visualIdx], height: sizes[visualIdx], borderRadius: '50%',
                  background: `${color}22`, border: `2px solid ${color}`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: sizes[visualIdx] * 0.36, fontWeight: 700, color
                }}>
                  {entry.full_name?.[0]?.toUpperCase() || '?'}
                </div>
                <div style={{ fontSize: 20 }}>{['🥈', '🥇', '🥉'][visualIdx]}</div>
                <div style={{ fontSize: 13, fontWeight: 600, color: '#e2e8f0' }}>{entry.full_name}</div>
                <div style={{ fontSize: 13, color: '#fbbf24', fontWeight: 600 }}>⚡ {entry.total_points}</div>
                <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', justifyContent: 'center' }}>
                  {entry.badges?.slice(0, 3).map((b, i) => (
                    <span key={i} title={b.name} style={{ fontSize: 16 }}>{b.icon}</span>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Full list */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {leaderboard.map((entry) => (
          <div key={entry.rank} style={{
            display: 'flex', alignItems: 'center', gap: 14,
            padding: '14px 16px',
            background: isMe(entry) ? '#0ea5e915' : '#1e293b',
            border: isMe(entry) ? '1px solid #0ea5e950' : '1px solid #334155',
            borderRadius: 12, transition: 'all .2s'
          }}>

            {/* Rank */}
            <div style={{
              minWidth: 36, textAlign: 'center',
              fontSize: entry.rank <= 3 ? 20 : 14,
              fontWeight: 700,
              color: RANK_COLORS[entry.rank - 1] || '#64748b'
            }}>
              {entry.rank <= 3 ? ['🥇', '🥈', '🥉'][entry.rank - 1] : `#${entry.rank}`}
            </div>

            {/* Avatar */}
            <div style={{
              width: 44, height: 44, borderRadius: '50%', flexShrink: 0,
              background: isMe(entry) ? '#0ea5e930' : '#334155',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 18, fontWeight: 700,
              color: isMe(entry) ? '#0ea5e9' : '#94a3b8'
            }}>
              {entry.full_name?.[0]?.toUpperCase() || '?'}
            </div>

            {/* Name + badges */}
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 15, fontWeight: 600, color: '#f1f5f9' }}>{entry.full_name}</span>
                {isMe(entry) && (
                  <span style={{ fontSize: 11, background: '#0ea5e9', color: '#fff', borderRadius: 8, padding: '2px 8px' }}>
                    You
                  </span>
                )}
              </div>
              <div style={{ display: 'flex', gap: 6, marginTop: 4, alignItems: 'center' }}>
                {entry.badges?.slice(0, 4).map((b, i) => (
                  <span key={i} title={b.name} style={{ fontSize: 14 }}>{b.icon}</span>
                ))}
                {entry.streak_weeks > 1 && (
                  <span style={{ fontSize: 11, color: '#f97316', background: '#f9731015', borderRadius: 6, padding: '1px 6px' }}>
                    🔥 {entry.streak_weeks}w streak
                  </span>
                )}
              </div>
            </div>

            {/* Points */}
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 18, fontWeight: 700, color: '#fbbf24' }}>⚡ {entry.total_points}</div>
              <div style={{ fontSize: 11, color: '#64748b' }}>{entry.badge_count} badge{entry.badge_count !== 1 ? 's' : ''}</div>
            </div>
          </div>
        ))}

        {leaderboard.length === 0 && (
          <div style={{ textAlign: 'center', padding: '48px 0', color: '#64748b' }}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>🌱</div>
            <div style={{ fontSize: 16 }}>No contributors yet — be the first!</div>
          </div>
        )}
      </div>

      {/* CTA for guests */}
      {!isAuthenticated && (
        <div style={{ marginTop: 24, textAlign: 'center', padding: '20px',
          background: '#1e293b', borderRadius: 12, border: '1px dashed #334155' }}>
          <p style={{ margin: '0 0 12px', color: '#94a3b8', fontSize: 14 }}>
            Report civic issues to earn points and climb the leaderboard
          </p>
          <button onClick={() => navigate('/register')}
            style={{ background: '#0ea5e9', color: '#fff', border: 'none',
              borderRadius: 10, padding: '10px 24px', fontSize: 14, fontWeight: 600, cursor: 'pointer' }}>
            Join CivicSolve →
          </button>
        </div>
      )}
    </div>
  )
}


function MyStatsTab({ myStats, myRank }) {
  if (!myStats) return (
    <div style={{ color: '#64748b', textAlign: 'center', padding: 40 }}>
      No stats yet — submit a complaint to start earning!
    </div>
  )

  const reasonLabel = {
    complaint_submitted: '📝 Complaint submitted',
    complaint_resolved:  '✅ Complaint resolved',
    upvote_given:        '👍 Upvote given',
    upvote_received:     '⬆️ Upvote received',
    streak_bonus:        '🔥 Streak bonus',
    badge_bonus:         '🏅 Badge earned',
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

      {/* Summary cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
        {[
          { label: 'Total Points', value: `⚡ ${myStats.total_points}`, color: '#fbbf24' },
          { label: 'Global Rank',  value: myRank ? `#${myRank}` : '—',  color: '#0ea5e9' },
          { label: 'Streak',       value: `🔥 ${myStats.streak_weeks}w`, color: '#f97316' },
        ].map(c => (
          <div key={c.label} style={{
            background: '#1e293b', borderRadius: 12,
            padding: '16px', textAlign: 'center', border: '1px solid #334155'
          }}>
            <div style={{ fontSize: 11, color: '#64748b', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 1 }}>
              {c.label}
            </div>
            <div style={{ fontSize: 22, fontWeight: 700, color: c.color }}>{c.value}</div>
          </div>
        ))}
      </div>

      {/* Badges */}
      <div style={{ background: '#1e293b', borderRadius: 12, padding: 16, border: '1px solid #334155' }}>
        <div style={{ fontSize: 14, fontWeight: 600, color: '#94a3b8', marginBottom: 14 }}>Your Badges</div>
        {myStats.badges?.length === 0 ? (
          <p style={{ color: '#475569', fontSize: 13, margin: 0 }}>No badges yet — keep contributing!</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {myStats.badges.map((b, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ fontSize: 28 }}>{b.icon}</span>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 600, color: '#e2e8f0' }}>{b.name}</div>
                  <div style={{ fontSize: 12, color: '#64748b' }}>{b.description}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Recent transactions */}
      <div style={{ background: '#1e293b', borderRadius: 12, padding: 16, border: '1px solid #334155' }}>
        <div style={{ fontSize: 14, fontWeight: 600, color: '#94a3b8', marginBottom: 14 }}>Recent Activity</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {myStats.recent_transactions?.map((t, i) => (
            <div key={i} style={{
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              padding: '8px 0',
              borderBottom: i < myStats.recent_transactions.length - 1 ? '1px solid #0f172a' : 'none'
            }}>
              <div>
                <div style={{ fontSize: 13, color: '#e2e8f0' }}>{reasonLabel[t.reason] || t.reason}</div>
                <div style={{ fontSize: 11, color: '#475569', marginTop: 2 }}>{t.note}</div>
              </div>
              <div style={{ fontSize: 15, fontWeight: 700, color: t.points > 0 ? '#22c55e' : '#ef4444' }}>
                {t.points > 0 ? '+' : ''}{t.points}
              </div>
            </div>
          ))}
        </div>
      </div>

    </div>
  )
}