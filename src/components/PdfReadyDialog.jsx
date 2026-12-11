import { useState } from 'react';
import { Dialog } from './Dialog.jsx';
import { Icon } from './Icon.jsx';

/** O aparelho consegue compartilhar arquivos (WhatsApp, e-mail, Drive…)? */
function canShareFile(file) {
  try {
    return Boolean(navigator.canShare?.({ files: [file] }));
  } catch {
    return false;
  }
}

/**
 * Depois de gerar o PDF: pergunta se a pessoa quer compartilhar ou baixar.
 * O compartilhamento precisa de um toque da pessoa (regra dos navegadores),
 * por isso o PDF é gerado antes e esta janela oferece os botões.
 */
export function PdfReadyDialog({ pdf, onDownload, onClose, onError }) {
  return (
    <Dialog open={Boolean(pdf)} onClose={onClose} className="dialog--card" aria-labelledby="pdf-ready-title">
      {pdf ? <PdfReady pdf={pdf} onDownload={onDownload} onClose={onClose} onError={onError} /> : null}
    </Dialog>
  );
}

function PdfReady({ pdf, onDownload, onClose, onError }) {
  const [file] = useState(() => new File([pdf.blob], pdf.filename, { type: 'application/pdf' }));
  const [shareable] = useState(() => canShareFile(file));
  const [sharing, setSharing] = useState(false);

  const share = async () => {
    setSharing(true);
    try {
      await navigator.share({ files: [file], title: pdf.title });
      onClose();
    } catch (error) {
      if (error?.name !== 'AbortError') onError?.();
    } finally {
      setSharing(false);
    }
  };

  return (
    <div className="dialog__body pdf-ready">
      <div className="pdf-ready__icon" aria-hidden="true"><Icon name="pdf" /></div>
      <h2 id="pdf-ready-title" className="dialog__title">PDF pronto</h2>
      <p className="dialog__text">{pdf.title}. O que você quer fazer com o arquivo?</p>
      {pdf.pending ? (
        <div className="alert" role="note">
          <Icon name="alert" />
          <p>
            {pdf.pending === 1
              ? '1 dia está com horários incompletos e não entra no total.'
              : `${pdf.pending} dias estão com horários incompletos e não entram no total.`}
          </p>
        </div>
      ) : null}
      <p className="pdf-ready__file">{pdf.filename}</p>
      <div className="pdf-ready__actions">
        {shareable ? (
          <button className="btn btn--primary btn--block" type="button" onClick={share} disabled={sharing} autoFocus>
            <Icon name="share" />
            Compartilhar
          </button>
        ) : null}
        <button className={`btn ${shareable ? 'btn--tint' : 'btn--primary'} btn--block`} type="button" onClick={onDownload} autoFocus={!shareable}>
          <Icon name="install" />
          Baixar PDF
        </button>
        <button className="btn btn--ghost btn--block" type="button" onClick={onClose}>Fechar</button>
      </div>
    </div>
  );
}
