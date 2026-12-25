import { Plus } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useDashboard, type Dashboard as Data, type Month } from '../api';
import { DashboardPanel } from '../components/DashboardPanel';
import { FollowUps, RecentActivity } from '../components/DashboardLists';
import { DealForm } from '../components/DealForm';
import { Funnel } from '../components/Funnel';
import { Empty, Load, PageTitle } from '../components/PageState';
import { monthName, plural, wholeMoney } from '../format';

const WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
const LONG_MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
const AXIS = {
  tickLine: false,
  axisLine: false,
  tick: { fill: 'var(--color-muted)', fontSize: 12, fontFamily: 'JetBrains Mono Variable' },
};
const TOOLTIP = {
  border: 'none',
  borderRadius: 12,
  background: 'var(--color-raised)',
  color: 'var(--color-ink)',
  boxShadow: '0 6px 20px var(--color-tooltip-shadow)',
  fontSize: 13,
};

export function tagline({ won_this_month: won, follow_ups_due: due, deal_count }: Data): string {
  if (deal_count === 0) return 'Add your first deal to see how sales are going.';
  const count = (n: number) => WORDS[n] ?? String(n);
  const month = LONG_MONTHS[Number(won.month.slice(5)) - 1];
  const follow = due.overdue + due.today;
  return `${count(won.count)} ${won.count === 1 ? 'deal' : 'deals'} won so far in ${month}, and ${count(follow).toLowerCase()} ${follow === 1 ? 'follow-up is' : 'follow-ups are'} due.`;
}

function Figure({
  label,
  value,
  color,
  children,
}: {
  label: string;
  value: string;
  color: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-label={label}
      className={`flex min-h-[124px] flex-col rounded-2xl px-5 py-4 ${color}`}
    >
      <h2 className="font-semibold">{label}</h2>
      <p className="mt-auto font-mono text-4xl leading-tight font-bold tracking-[-0.07em]">
        {value}
      </p>
      <p className="mt-1 text-[13px] font-medium">{children}</p>
    </section>
  );
}

const period = (months: Month[]) => {
  const [first, last] = [months[0].month, months[months.length - 1].month];
  return first.slice(0, 4) === last.slice(0, 4)
    ? `By month, ${last.slice(0, 4)}`
    : `By month, ${monthName(first)} ${first.slice(0, 4)} to ${monthName(last)} ${last.slice(0, 4)}`;
};

function RevenueChart({ months }: { months: Month[] }) {
  const data = months.map((m) => ({
    ...m,
    name: monthName(m.month),
    dollars: Math.round(m.value_cents / 100),
  }));
  return (
    <ResponsiveContainer>
      <LineChart data={data} margin={{ top: 24, right: 34 }}>
        <CartesianGrid vertical={false} stroke="var(--color-column)" />
        <XAxis dataKey="name" {...AXIS} interval={0} tickMargin={8} />
        <YAxis {...AXIS} width={60} tickFormatter={(v: number) => wholeMoney(v * 100)} />
        <Tooltip
          contentStyle={TOOLTIP}
          itemStyle={{ color: 'var(--color-tooltip-revenue)' }}
          formatter={(v) => [wholeMoney(Number(v) * 100), 'Revenue won']}
        />
        <Line
          dataKey="dollars"
          stroke="var(--color-cerulean)"
          strokeWidth={3}
          dot={{ r: 4, fill: 'var(--color-cerulean)', stroke: 'var(--color-panel)' }}
          activeDot={{ r: 6 }}
          isAnimationActive={false}
        >
          {/* This month's figure stands on the chart; the rest show on hover. */}
          <LabelList
            dataKey="dollars"
            content={({ x, y, value, index }) =>
              index === data.length - 1 && (
                <text
                  x={Number(x)}
                  y={Number(y) - 12}
                  textAnchor="middle"
                  className="fill-ink font-mono text-xs font-semibold"
                >
                  {wholeMoney(Number(value) * 100)}
                </text>
              )
            }
          />
        </Line>
      </LineChart>
    </ResponsiveContainer>
  );
}

function DealsChart({ months }: { months: Month[] }) {
  const data = months.map((m) => ({ ...m, name: monthName(m.month) }));
  return (
    <ResponsiveContainer>
      <BarChart data={data} margin={{ top: 20 }}>
        <XAxis dataKey="name" {...AXIS} interval={0} tickFormatter={(name: string) => name[0]} />
        <Tooltip
          contentStyle={TOOLTIP}
          cursor={{ fill: 'var(--color-page)' }}
          formatter={(v) => [String(v), 'Deals won']}
        />
        <Bar
          dataKey="count"
          fill="var(--color-coral)"
          radius={[5, 5, 0, 0]}
          isAnimationActive={false}
        >
          <LabelList
            dataKey="count"
            position="top"
            fill="var(--color-ink)"
            className=" font-mono text-xs font-semibold"
          />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

function Content({ data, onAddDeal }: { data: Data; onAddDeal: () => void }) {
  const { won_this_month: won, won_last_month: last, open, follow_ups_due: due } = data;
  return (
    <>
      <PageTitle>Dashboard</PageTitle>
      <p className="mt-1.5 font-serif text-2xl">{tagline(data)}</p>
      <div className="mt-[26px] mb-4 grid grid-cols-4 gap-4">
        <Figure
          label="Revenue won this month"
          value={wholeMoney(won.value_cents)}
          color="bg-green text-midnight"
        >
          {plural(won.count, 'deal')}, {wholeMoney(last.value_cents)} last month
        </Figure>
        <Figure
          label="Open pipeline"
          value={wholeMoney(open.value_cents)}
          color="bg-marigold text-midnight"
        >
          {plural(open.count, 'open deal')}
        </Figure>
        <Figure
          label="Expected revenue"
          value={wholeMoney(data.expected_cents)}
          color="bg-coral text-midnight"
        >
          Value times probability of close
        </Figure>
        <Figure
          label="Follow-ups due"
          value={String(due.overdue + due.today)}
          color="bg-won text-on-won"
        >
          {due.overdue > 0 && (
            <span className="badge bg-raspberry-ink mr-1.5 text-white">{due.overdue} overdue</span>
          )}
          {due.today} due today
        </Figure>
      </div>

      <div className="mb-4 grid h-[390px] grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] grid-rows-1 gap-4">
        <DashboardPanel title="Revenue won" note={period(data.months)}>
          <div className="mt-3 min-h-0 flex-1">
            <RevenueChart months={data.months} />
          </div>
        </DashboardPanel>
        <DashboardPanel title="Follow-ups">
          <FollowUps items={data.follow_ups} />
        </DashboardPanel>
      </div>

      <div className="grid h-[430px] grid-cols-[minmax(0,.9fr)_minmax(0,1.4fr)_minmax(0,1.25fr)] grid-rows-1 gap-4">
        <DashboardPanel title="Deals won" note={period(data.months)}>
          <div className="mt-3 min-h-0 flex-1">
            <DealsChart months={data.months} />
          </div>
        </DashboardPanel>
        <DashboardPanel
          title="Sales funnel"
          note="Value of open and won deals that reached each stage"
        >
          {data.deal_count === 0 ? (
            <Empty title="No deals yet" hint="The funnel appears once you add one.">
              <button type="button" className="btn btn-primary" onClick={onAddDeal}>
                <Plus size={16} aria-hidden /> Add deal
              </button>
            </Empty>
          ) : (
            <div className="mt-4 min-h-0 flex-1">
              <Funnel stages={data.funnel} />
            </div>
          )}
        </DashboardPanel>
        <DashboardPanel title="Recent activity">
          <RecentActivity items={data.recent} />
        </DashboardPanel>
      </div>
    </>
  );
}

export function Dashboard() {
  const [adding, setAdding] = useState(false);
  return (
    <div className="max-w-[1460px]">
      <Load query={useDashboard()}>
        {(data) => <Content data={data} onAddDeal={() => setAdding(true)} />}
      </Load>
      {adding && <DealForm onClose={() => setAdding(false)} />}
    </div>
  );
}
