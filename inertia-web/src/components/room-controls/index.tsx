import { useRef } from 'preact/hooks';
import style from './style.module.scss';
import { usePopup } from '../../utils/popup';
import { Popup } from '../popup';
import HomeIcon from '@material-symbols/svg-600/outlined/home.svg';
import LinkIcon from '@material-symbols/svg-600/outlined/link.svg';

export const AppControls = () => {
  const sharePopupElement = useRef<HTMLDivElement>(null);
  const popup = usePopup();

  return (
    <>
      <div className={style.controls}>
        <div className={style.controlGroup}>
          <a href="/">
            <HomeIcon className={style.control} />
          </a>
          <a
            onClick={() => {
              navigator.clipboard
                .writeText(window.location.href)
                .then(() => popup(sharePopupElement.current))
                .catch((e) => {
                  throw new Error('Failed to write to clipboard: ', e);
                });
            }}
          >
            <LinkIcon className={style.control} />
            <Popup ref={sharePopupElement}>
              Shareable link copied to clipboard!
            </Popup>
          </a>
        </div>
        {/* <div className={style.controlGroup}>
          <a>
            <SettingsIcon className={style.control} />
          </a>
        </div> */}
      </div>
    </>
  );
};
