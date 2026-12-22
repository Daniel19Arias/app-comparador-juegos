import { DEMOS, DEMO_NOTE } from '../features/redeemDemo';
import { useRedeemDemo } from '../features/useRedeemDemo';

/** «Ver cómo se canjea»: una pantalla ilustrada por paso, que se reproduce sola o se toca. */
export function RedeemDemo() {
  const d = useRedeemDemo();
  const { step, index, last, playing } = d;
  return (
    <section className="demo card" id="canje" aria-label="Demostración de cómo canjear">
      <h2 className="h2">Cómo se canjea, paso a paso</h2>
      <div className="demo-tabs" role="group" aria-label="Elige la tienda">
        {DEMOS.map((x) => <button key={x.id} type="button" className="chip" aria-pressed={d.demo.id === x.id} onClick={() => d.select(x.id)}>{x.label}</button>)}
      </div>
      <div className="demo-phone">
        <div className="demo-bar">{step.where}</div>
        <div className="demo-screen" key={`${d.demo.id}-${index}`}>
          {!step.cta && <span className="demo-ok" aria-hidden="true">✓</span>}
          <p className="demo-title">{step.title}</p>
          {step.lines.map((l) => <p key={l} className="demo-field">{l}</p>)}
          {step.cta && <button type="button" className="btn btn-p demo-cta" onClick={() => d.go(index + 1)}>{step.cta}<span className="demo-finger" aria-hidden="true" /></button>}
        </div>
      </div>
      <p className="demo-cap" role="status"><b>Paso {index + 1} de {last + 1}.</b> {step.caption}</p>
      <div className="demo-dots" aria-hidden="true">{d.demo.steps.map((s, i) => <i key={s.caption} data-on={i <= index} />)}</div>
      <div className="demo-ctl">
        <button type="button" className="btn btn-s btn-m demo-arrow" aria-label="Anterior" disabled={index === 0} onClick={() => d.go(index - 1)}>‹</button>
        <button type="button" className="btn btn-p btn-m" onClick={d.toggle}>{playing ? 'Pausar' : index === last ? 'Ver otra vez' : '▶ Reproducir'}</button>
        <button type="button" className="btn btn-s btn-m demo-arrow" aria-label="Siguiente" disabled={index === last} onClick={() => d.go(index + 1)}>›</button>
      </div>
      <p className="xs muted">{DEMO_NOTE}</p>
    </section>
  );
}
