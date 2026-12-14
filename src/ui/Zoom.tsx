/** The photos full screen, with pinch and double-tap zoom. Loaded only when a photo is first tapped. */
import Lightbox from 'yet-another-react-lightbox';
import Counter from 'yet-another-react-lightbox/plugins/counter';
import Thumbnails from 'yet-another-react-lightbox/plugins/thumbnails';
import ZoomPlugin from 'yet-another-react-lightbox/plugins/zoom';
import 'yet-another-react-lightbox/styles.css';
import 'yet-another-react-lightbox/plugins/counter.css';
import 'yet-another-react-lightbox/plugins/thumbnails.css';

export default function Zoom({ photos, index, onView, onClose }: {
  photos: string[]; index: number; onView: (index: number) => void; onClose: () => void;
}) {
  const many = photos.length > 1;
  return (
    <Lightbox
      open index={index} close={onClose} slides={photos.map((src) => ({ src }))}
      plugins={many ? [ZoomPlugin, Thumbnails, Counter] : [ZoomPlugin]}
      carousel={{ finite: true }} zoom={{ maxZoomPixelRatio: 3 }}
      thumbnails={{ width: 56, height: 56, padding: 0, gap: 8, border: 2, borderRadius: 10, imageFit: 'cover' }}
      on={{ view: ({ index: seen }) => onView(seen) }}
      render={many ? undefined : { buttonPrev: () => null, buttonNext: () => null }}
    />
  );
}
