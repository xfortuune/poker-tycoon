import { ACHIEVEMENTS } from '../game/achievements';
import { calendar } from '../game/state';
import { useStore } from '../store';
import Modal from './Modal';

export default function AchievementsPanel() {
  const game = useStore((s) => s.game)!;
  const openModal = useStore((s) => s.openModal);
  const got = Object.keys(game.achievements).length;

  return (
    <Modal title={`Logros · ${got}/${ACHIEVEMENTS.length}`} onClose={() => openModal(null)} wide>
      <div className="bar bar-progress ach-progress">
        <div style={{ width: `${(got / ACHIEVEMENTS.length) * 100}%` }} />
      </div>
      <div className="ach-grid">
        {ACHIEVEMENTS.map((a) => {
          const week = game.achievements[a.id];
          const unlocked = week !== undefined;
          const cal = unlocked ? calendar(Math.max(0, week - 1)) : null;
          return (
            <div key={a.id} className={`ach ${unlocked ? 'on' : ''}`}>
              <span className="ach-icon">{unlocked ? a.icon : '🔒'}</span>
              <div>
                <strong>{a.name}</strong>
                <span className="muted small">{a.desc}</span>
                {cal && (
                  <span className="gold small">
                    Año {cal.year}, semana {cal.week}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </Modal>
  );
}
