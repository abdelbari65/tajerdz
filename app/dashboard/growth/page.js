"use client";
import { useStore } from "../StoreContext";
import { useSaveStore } from "../useSaveStore";
import PageHead, { SaveBar, CardHead } from "@/components/PageHead";
import Icon from "@/components/Icon";

const DEF_TAGS = [{ n: "عاجل", c: "#e11d48" }, { n: "يعيط غدوة", c: "#f59e0b" }, { n: "ما ردّش مرتين", c: "#a855f7" }, { n: "زبون VIP", c: "#059669" }];
const Tg = ({ on, set, title, desc }) => <label className="tg"><span><b>{title}</b>{desc && <span className="small mute" style={{ display: "block" }}>{desc}</span>}</span><input type="checkbox" checked={!!on} onChange={e => set(e.target.checked)} /><i /></label>;
export default function Growth() {
  const { store } = useStore();
  const { v, set, save, busy, msg, err } = useSaveStore([["theme", store.theme || {}]]);
  const t = v.theme || {}, st = (k, x) => set("theme", { ...t, [k]: x });
  const tags = t.tags || DEF_TAGS;
  return (<>
    <PageHead title="أدوات النمو" sub="خلّي الزبون يرجع يشري، وقلّل الوهمي، ونظّم الخدمة." />
    <form onSubmit={e => { e.preventDefault(); save({ theme: t }); }}>
      <div className="gr-g">
        <div className="card">
          <CardHead icon="gift" title="كوبون للزبون اللي يرجع" desc="كي تتسلم الطلبية، يتعمل كود تخفيض خاص بيه، ويتزاد وحدو في رسالة الواتساب." />
          <Tg on={+t.back_pct > 0} set={x => st("back_pct", x ? 10 : 0)} title="تفعيل" />
          {+t.back_pct > 0 && <><label>نسبة التخفيض %</label><input type="number" min="1" max="90" value={t.back_pct} onChange={e => st("back_pct", +e.target.value)} /></>}
        </div>
        <div className="card">
          <CardHead icon="star" title="نقاط الولاء" desc="الزبون يربح نقاط مع كل طلبية مسلّمة، ويشوفها في صفحة التتبع." />
          <Tg on={t.points_on} set={x => st("points_on", x)} title="تفعيل النقاط" />
          {t.points_on && <div className="row" style={{ flexWrap: "nowrap" }}>
            <div className="f" style={{ flex: 1 }}><label>نقطة وحدة لكل (دج)</label><input type="number" min="10" value={t.points_per ?? 100} onChange={e => st("points_per", +e.target.value)} /></div>
            <div className="f" style={{ flex: 1 }}><label>قيمة 100 نقطة (دج)</label><input type="number" min="1" value={t.points_value ?? 500} onChange={e => st("points_value", +e.target.value)} /></div>
          </div>}
          {t.points_on && <p className="small mute">تبدّل النقاط بكوبون من صفحة الزبائن.</p>}
        </div>
        <div className="card">
          <CardHead icon="shield" title="حماية بالـ IP" desc="نفس الجهاز/الأنترنت ما يقدرش يبعث بزاف طلبيات في نهار." />
          <label>أقصى عدد طلبيات من نفس الـ IP في 24 ساعة (0 = بلا حد)</label>
          <input type="number" min="0" value={t.ip_limit ?? 0} onChange={e => st("ip_limit", +e.target.value)} />
          <p className="small mute">تقدر تحظر IP من نافذة الطلبية. وفي الطلبيات تبان علامة ⚠ إذا الزبون رجّع عند متاجر أخرى في TajerDZ.</p>
        </div>
        <div className="card">
          <CardHead icon="team" title="توزيع الطلبيات على الفريق" desc="كل طلبية جديدة تروح وحدها للعامل اللي عندو أقل طلبيات اليوم." />
          <Tg on={t.auto_assign} set={x => st("auto_assign", x)} title="توزيع أوتوماتيكي" />
        </div>
        <div className="card">
          <CardHead icon="send" title="تقرير يومي في تيليغرام" desc="كل ليلة على 21:00: الطلبيات، التأكيد، التسليم، والمبيعات." />
          <Tg on={t.daily_report !== false} set={x => st("daily_report", x)} title="بعثلي التقرير" desc="لازم تكون ربطت تيليغرام في التكاملات" />
        </div>
        <div className="card">
          <CardHead icon="tag" title="تصنيفات الطلبيات" desc="حالات خاصة بيك تحطها على الطلبيات." />
          {tags.map((x, i) => <div key={i} className="row" style={{ flexWrap: "nowrap", marginBottom: 6 }}>
            <input type="color" value={x.c} onChange={e => st("tags", tags.map((y, j) => j === i ? { ...y, c: e.target.value } : y))} style={{ width: 46, padding: 2 }} />
            <input value={x.n} onChange={e => st("tags", tags.map((y, j) => j === i ? { ...y, n: e.target.value } : y))} style={{ flex: 1 }} />
            <button type="button" className="btn light sm" onClick={() => st("tags", tags.filter((_, j) => j !== i))} aria-label="حذف"><Icon name="trash" size={15} /></button></div>)}
          {tags.length < 12 && <button type="button" className="btn soft sm" onClick={() => st("tags", [...tags, { n: "تصنيف جديد", c: "#0ea5e9" }])}><Icon name="plus" size={15} />إضافة</button>}
        </div>
      </div>
      <SaveBar busy={busy} msg={msg} err={err} />
    </form>
  </>);
}
