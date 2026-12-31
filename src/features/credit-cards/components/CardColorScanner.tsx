import { useEffect, useRef, useState } from "react";
import { Button } from "../../../components/common/Button";
import { Modal } from "../../../components/common/Modal";
import { Notice } from "../../../components/common/Notice";
import formStyles from "../../../components/common/Form.module.css";
import { useTexts } from "../../../i18n/LanguageProvider";
import { mainColor } from "../card-color";
import styles from "./CardColorScanner.module.css";

/** So few pixels that nothing on the card can be read. */
const WIDTH = 24;
const HEIGHT = 15;
/** The part of the picture inside the frame on the screen. */
const FRAME_WIDTH = 0.8;
const FRAME_RATIO = WIDTH / HEIGHT;

interface Props {
  onPick: (color: string) => void;
  onClose: () => void;
}

/** Reads the middle of the picture. It exists only in memory and is never made into a file. */
function readColor(video: HTMLVideoElement, canvas: HTMLCanvasElement): string | null {
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context || video.videoWidth === 0) return null;
  // The screen shows only the largest part of the picture that has the shape of a card.
  const shown = Math.min(video.videoWidth, video.videoHeight * FRAME_RATIO);
  const width = shown * FRAME_WIDTH;
  const height = width / FRAME_RATIO;
  const [x, y] = [(video.videoWidth - width) / 2, (video.videoHeight - height) / 2];
  context.drawImage(video, x, y, width, height, 0, 0, WIDTH, HEIGHT);
  const { data } = context.getImageData(0, 0, WIDTH, HEIGHT);
  context.clearRect(0, 0, WIDTH, HEIGHT);
  return mainColor(data);
}

/** Shows the camera and takes only the color of the card. The camera stops with this window. */
export function CardColorScanner({ onPick, onClose }: Props) {
  const t = useTexts();
  const video = useRef<HTMLVideoElement>(null);
  const [color, setColor] = useState<string | null>(null);
  const [hasFailed, setHasFailed] = useState(false);

  useEffect(() => {
    let stream: MediaStream | undefined;
    let isClosed = false;
    const canvas = document.createElement("canvas");
    canvas.width = WIDTH;
    canvas.height = HEIGHT;
    const stop = () => stream?.getTracks().forEach((track) => track.stop());

    async function start() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: "environment" },
        });
        if (isClosed) return stop();
        const element = video.current;
        if (!element) return;
        element.srcObject = stream;
        await element.play();
      } catch {
        if (!isClosed) setHasFailed(true);
      }
    }
    void start();
    const timer = setInterval(() => {
      if (video.current) setColor(readColor(video.current, canvas));
    }, 250);
    return () => {
      isClosed = true;
      clearInterval(timer);
      stop();
    };
  }, []);

  return (
    <Modal title={t.cards.scanColor} icon="camera" description={t.cards.scanText} onClose={onClose}>
      {hasFailed ? (
        <div className={styles.content}>
          <Notice tone="error">{t.cards.scanFailed}</Notice>
        </div>
      ) : (
        <div className={styles.content}>
          <div className={styles.picture}>
            <video ref={video} className={styles.video} muted playsInline aria-hidden="true" />
            <span className={styles.frame} />
          </div>
          <p className={styles.result}>
            <svg className={styles.color} viewBox="0 0 32 32" aria-hidden="true">
              <circle cx="16" cy="16" r="15" fill={color ?? "transparent"} />
            </svg>
            {color ? t.cards.scanFound : t.cards.scanWaiting}
          </p>
        </div>
      )}
      <div className={formStyles.actions}>
        <Button onClick={onClose}>{t.common.cancel}</Button>
        {!hasFailed && (
          <Button
            variant="primary"
            icon="circle-check"
            disabled={color === null}
            onClick={() => color && onPick(color)}
          >
            {t.cards.scanUse}
          </Button>
        )}
      </div>
    </Modal>
  );
}
