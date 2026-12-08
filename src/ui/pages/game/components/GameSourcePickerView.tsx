import { ResourceUploadDialog } from './ResourceUploadDialog';
import { localizeLabel, localizeText } from '../../../shared/i18n/translate';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { usePortalHost } from '../../../shared/portalHost';
import { Modal } from './Modal';
import { GameGuideDialog } from './GameGuideDialog';
import { parseRa2RelayUrl } from '../../../../games/ra2/networkTransport';
import type { GameSource } from '../../../../games/source';
import { useGameSourcePicker } from '../hooks/useGameSourcePicker';
import { Ra2Screen } from './ra2menu/Ra2Screen';
import { Ra2MenuPanel } from './ra2menu/Ra2MenuPanel';
import { Ra2MenuHeader } from './ra2menu/Ra2MenuHeader';
import { Ra2MenuNav } from './ra2menu/Ra2MenuNav';
import { Ra2MenuButton } from './ra2menu/Ra2MenuButton';
import './GameSourcePicker.css';
import { Ra2LoadingView, Ra2MenuFooter } from './ra2menu/Ra2LoadingView';

/** First screen uses the shared classic-console backdrop, command column, and footer. */
export function GameSourcePickerView({ onSelected }: { onSelected(source: GameSource): void }) {
  const portalHost = usePortalHost();
  const props = useGameSourcePicker(onSelected);
  const [resourcePickerOpen, setResourcePickerOpen] = useState(false);
  const [informationOpen, setInformationOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [relay, setRelay] = useState(() => new URLSearchParams(window.location.search).get('relay') ?? '');
  const [networkEnabled, setNetworkEnabled] = useState(() => {
    const query = new URLSearchParams(window.location.search);
    return query.get('network') !== '0' && (query.get('network') === '1' || query.has('relay'));
  });
  let relayError = '';
  try {
    if (networkEnabled) parseRa2RelayUrl(relay);
  } catch (error) {
    relayError = (error as Error).message;
  }
  const updateRelay = (value: string) => {
    setRelay(value);
    try {
      const address = parseRa2RelayUrl(value);
      const url = new URL(window.location.href);
      url.searchParams.set('network', '1');
      if (address) url.searchParams.set('relay', value.trim());
      else url.searchParams.delete('relay');
      window.history.replaceState(window.history.state, '', url);
    } catch {
      /* Keep invalid drafts in the input and disable startup; update configuration only after correction. */
    }
  };
  const toggleNetwork = (enabled: boolean) => {
    setNetworkEnabled(enabled);
    const url = new URL(window.location.href);
    url.searchParams.set('network', enabled ? '1' : '0');
    if (!enabled) url.searchParams.delete('relay');
    else {
      try {
        const value = parseRa2RelayUrl(relay);
        if (value) url.searchParams.set('relay', relay.trim());
      } catch {
        /* Retain the input draft and show the validation error. */
      }
    }
    window.history.replaceState(window.history.state, '', url);
  };
  const state = props.manifest;
  const reportedError = useRef(props.error);
  useEffect(() => {
    if (props.busy || props.awaitingSelection) return;
    const previous = reportedError.current;
    reportedError.current = props.error;
    if (!resourcePickerOpen && props.error && props.error !== previous) setResourcePickerOpen(true);
  }, [props.busy, props.awaitingSelection, props.error, resourcePickerOpen]);
  const entries = state
    ? [
        ...state.manifest.playerRequired.map((file) => ({
          ...file,
          optional: false,
          ok: state.present.has(file.name.toLowerCase()),
        })),
        ...state.manifest.playerOptional.map((file) => ({
          ...file,
          optional: true,
          ok:
            state.present.has(file.name.toLowerCase()) ||
            (file.directory !== undefined && [...state.present].some((name) => name.startsWith(file.directory!))),
        })),
      ]
    : [];
  const systemStatus = props.awaitingSelection
    ? 'ОЖИДАНИЕ ФАЙЛОВ'
    : props.busy
      ? 'ЗАГРУЗКА'
      : props.error
        ? 'ОШИБКА РЕСУРСОВ'
        : props.hasResources
          ? 'ВЫБОР ВЕРСИИ'
          : 'ГОТОВ';
  return (
    <section className="game-folder-panel game-source-picker" aria-labelledby="source-picker-title">
      <input ref={props.moRef} type="file" accept=".zip,.rar,.7z" hidden onChange={props.moChanged} />
      <input ref={props.archiveRef} type="file" accept=".zip,.exe,.rar,.7z" hidden onChange={props.archiveChanged} />
      <input ref={props.folderRef} type="file" multiple hidden onChange={props.folderChanged} />
      {props.busy && !props.awaitingSelection && !resourcePickerOpen ? (
        <Ra2LoadingView
          title="Выбор ресурсов игры"
          phase="Загрузка файлов..."
          detail={localizeText(props.description)}
          progressLabel={
            props.progress
              ? props.progress.totalFiles === null
                ? `Загружено файлов: ${props.progress.completedFiles}`
                : `Загружено файлов: ${props.progress.completedFiles}/${props.progress.totalFiles}`
              : localizeText(props.description)
          }
          progress={
            props.progress?.totalFiles ? (props.progress.completedFiles / props.progress.totalFiles) * 100 : undefined
          }
        />
      ) : (
        <Ra2Screen>
          <Ra2MenuPanel>
            <h3 id="source-picker-title" className="source-home-title">
              Выбор ресурсов игры
            </h3>
            <Ra2MenuHeader>
              <span className="status-terminal-label">СТАТУС СИСТЕМЫ</span>
              <span
                className={`status-terminal-readout ${props.error ? 'error' : props.busy && !props.awaitingSelection ? 'scanning' : ''}`}
                role="status"
              >
                <i aria-hidden="true" />
                {systemStatus}
              </span>
              <span className="status-terminal-divider" aria-hidden="true" />
              <span className="status-terminal-detail">
                {props.awaitingSelection
                  ? 'ВЫБЕРИТЕ ФАЙЛЫ ИГРЫ'
                  : props.busy
                    ? localizeText(props.description)
                    : props.description
                      ? localizeText(props.description)
                      : 'x86toARM Lab: ANDROID'}
              </span>
            </Ra2MenuHeader>
            <Ra2MenuNav label="Главное меню">
              <Ra2MenuButton data-monitor-action="upload-resources" onClick={() => setResourcePickerOpen(true)}>
                Загрузить игру
              </Ra2MenuButton>
              <Ra2MenuButton data-monitor-action="get-resources" onClick={() => setGuideOpen(true)}>
                О проекте
              </Ra2MenuButton>
              <Ra2MenuButton onClick={() => setInformationOpen(true)}>Сетевая игра</Ra2MenuButton>
              <span className="ra2-spacer" aria-hidden="true" />
              <a
                className="ra2-menu-btn"
                href="https://t.me/x86toarm_project"
                target="_blank"
                rel="noopener noreferrer"
              >
                <span className="ra2-menu-btn-label">x86toARM Lab</span>
              </a>
            </Ra2MenuNav>
            <div className="source-home-contact">
              <span>Порт для Android: </span>
              <a href="https://t.me/x86toarm_project" target="_blank" rel="noopener noreferrer">
                @x86toarm_project
              </a>
            </div>
          </Ra2MenuPanel>
          <Ra2MenuFooter />
        </Ra2Screen>
      )}
      {createPortal(
        <ResourceUploadDialog
          open={resourcePickerOpen}
          onClose={() => setResourcePickerOpen(false)}
          picker={props}
          launchError={relayError}
        />,
        portalHost,
      )}
      {createPortal(
        <GameGuideDialog
          open={guideOpen}
          setOpen={setGuideOpen}
          blocked={props.busy || props.awaitingSelection || informationOpen || resourcePickerOpen}
        />,
        portalHost,
      )}
      {createPortal(
        <Modal
          open={informationOpen && !props.busy}
          title="Сетевая игра"
          className="source-settings-dialog game-folder-panel"
          onClose={() => setInformationOpen(false)}
        >
          <header className="source-settings-header">
            <h2>Сетевая игра</h2>
            <button
              type="button"
              className="source-settings-close"
              aria-label="Закрыть"
              onClick={() => setInformationOpen(false)}
            >
              <span aria-hidden="true">×</span>
            </button>
          </header>
          <div className="ra2-content">
            <p className="source-picker-description" role="status" hidden={props.busy}>
              {localizeText(props.description)}
            </p>
            <div className="network-toggle-row">
              <label className="network-toggle">
                <input
                  type="checkbox"
                  checked={networkEnabled}
                  disabled={props.busy}
                  onChange={(event) => toggleNetwork(event.currentTarget.checked)}
                />
                <span className="network-toggle-led" aria-hidden="true"></span>
                Включить сеть
              </label>
              <span className="network-toggle-hint">Игра по сети с друзьями</span>
            </div>
            <div className="manifest-checklist" hidden={!state}>
              {entries.map((entry) => (
                <div
                  key={entry.name}
                  className={`manifest-line ${entry.ok ? 'ok' : 'missing'}${entry.optional ? ' optional' : ''}`}
                >
                  {entry.ok ? '✓' : '✗'} {entry.name} — {localizeLabel(entry.note)}
                  {entry.optional && !entry.ok ? ' (необязательно)' : ''}
                </div>
              ))}
              {state?.complete && <div className="manifest-line ok">Все нужные файлы готовы, запускаем…</div>}
            </div>
            {networkEnabled && (
              <div className="network-settings">
                <div className="relay-settings">
                  <label htmlFor="relay-address">Адрес relay-сервера (необязательно)</label>
                  <input
                    id="relay-address"
                    type="text"
                    value={relay}
                    disabled={props.busy}
                    placeholder="127.0.0.1:15176"
                    spellCheck={false}
                    autoCapitalize="none"
                    aria-invalid={!!relayError}
                    aria-describedby="relay-address-help"
                    onChange={(event) => updateRelay(event.currentTarget.value)}
                  />
                  <small id="relay-address-help">Оставьте пустым для сервера по умолчанию; все игроки должны указать один адрес.</small>
                  <small className="relay-tech-note">
                    Укажите хост и порт; для локальной сети используется WS, для остальных — WSS.
                  </small>
                  {relayError && <p role="alert">{localizeText(relayError)}</p>}
                </div>
              </div>
            )}
            <p className="source-picker-error" role="alert" hidden={!props.error}>
              {localizeText(props.error)}
            </p>
          </div>
        </Modal>,
        portalHost,
      )}
    </section>
  );
}
