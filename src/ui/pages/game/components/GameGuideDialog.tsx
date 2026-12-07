import { useEffect, useState, type Dispatch, type SetStateAction } from 'react';
import { useStore } from '../../../shared/state/useStore';
import { edgeRequest } from './edgeMouseNotice';
import { Modal } from './Modal';

const SKIPPED_KEY = 'ra2-vm-game-guide-skipped';
let seenThisPage = false;

/** Show x86toARM Lab info once per visit unless the user remembers a skip. */
export function GameGuideDialog({
  open,
  setOpen,
  blocked,
}: {
  open: boolean;
  setOpen: Dispatch<SetStateAction<boolean>>;
  blocked: boolean;
}) {
  const edgeNotice = useStore(edgeRequest);
  const [pending, setPending] = useState(() => {
    try {
      return !seenThisPage && localStorage.getItem(SKIPPED_KEY) !== '1';
    } catch {
      return !seenThisPage;
    }
  });

  useEffect(() => {
    if (!pending || blocked || edgeNotice) return;
    const visible = window.matchMedia('(orientation: landscape), (min-width: 861px)');
    const show = () => {
      if (!visible.matches) return;
      seenThisPage = true;
      setPending(false);
      setOpen(true);
    };
    show();
    visible.addEventListener('change', show);
    return () => visible.removeEventListener('change', show);
  }, [pending, blocked, edgeNotice, setOpen]);

  const close = () => setOpen(false);
  const skip = () => {
    try {
      localStorage.setItem(SKIPPED_KEY, '1');
    } catch {
      /* Storage denial still allows dismissal for the current page visit. */
    }
    close();
  };

  return (
    <Modal
      open={open && !blocked && !edgeNotice}
      title="x86toARM Lab"
      className="source-settings-dialog game-folder-panel game-guide-dialog resource-links-dialog"
      onClose={close}
    >
      <header className="source-settings-header">
        <h2>x86toARM Lab — Red Alert 2</h2>
        <button type="button" className="source-settings-close" aria-label="Закрыть" onClick={close}>
          <span aria-hidden="true">×</span>
        </button>
      </header>
      <p className="get-game-disclaimer">
        Некоммерческий порт для Android. Все права на игру и ресурсы принадлежат оригинальным авторам (EA).
      </p>
      <div className="ra2-content">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '12px' }}>
          <a
            className="dialog-button"
            style={{ textAlign: 'center', textDecoration: 'none', display: 'block' }}
            href="https://store.steampowered.com/app/2229850/Command_Conquer_Red_Alert_2_and_Yuris_Revenge/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Официальная версия в Steam ↗
          </a>
          <a
            className="dialog-button"
            style={{ textAlign: 'center', textDecoration: 'none', display: 'block' }}
            href="https://t.me/x86toarm_project"
            target="_blank"
            rel="noopener noreferrer"
          >
            Telegram-канал x86toARM Lab ↗
          </a>
        </div>
        <p className="get-game-ownership">
          Используйте только ваши легально приобретённые файлы игры.
        </p>
        <section className="game-guide" aria-label="Инструкция">
          <ul>
            <li>Нажмите «Load Game» и выберите папку или ZIP-архив с файлами игры.</li>
            <li>После выбора версии нажмите запуск — ресурсы сохранятся для следующих игр.</li>
          </ul>
        </section>
      </div>
      <div className="game-guide-actions">
        <button type="button" className="dialog-button" onClick={close}>
          Понятно
        </button>
        <button type="button" className="dialog-button" onClick={skip}>
          Больше не показывать
        </button>
      </div>
    </Modal>
  );
          }
