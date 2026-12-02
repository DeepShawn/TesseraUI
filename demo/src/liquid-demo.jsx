// LiquidUI 组件展示：platforms/web/liquid/src 里的原版 React 组件，由 scripts/build-liquid.mjs 打包成 demo/liquid-demo.js。
import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Button, Checkbox, Dialog, Glass, Input, Menu, Progress, RadioGroup, SearchField,
  SegmentedControl, Sheet, Slider, Spinner, Stepper, Switch, TabBar, Toolbar,
} from 'liquid-ui';

function Section({ title, stage, children }) {
  return (
    <section className="ld-section">
      <h2 className="ts-overline">{title}</h2>
      <div className={stage ? 'ld-row ld-stage' : 'ld-row'} data-glisse-backdrop={stage ? '' : undefined}>{children}</div>
    </section>
  );
}

function App() {
  const [volume, setVolume] = useState(40);
  const [dialog, setDialog] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [tab, setTab] = useState('home');
  return (
    <>
      <Section title="操作">
        <Button variant="filled">继续</Button>
        <Button>取消</Button>
        <Button destructive>删除</Button>
        <Button loading>保存中</Button>
        <Menu aria-label="更多" items={[{ label: '复制' }, { label: '分享' }, 'separator', { label: '删除', destructive: true }]} />
      </Section>
      <Section title="选择">
        <Switch aria-label="Wi-Fi" defaultChecked />
        <Switch aria-label="蓝牙" />
        <label className="ld-check"><Checkbox defaultChecked /> 显示隐藏文件</label>
        <SegmentedControl aria-label="范围" defaultValue="week" items={[{ value: 'day', label: '日' }, { value: 'week', label: '周' }, { value: 'month', label: '月' }]} />
        <RadioGroup aria-label="外观" orientation="horizontal" defaultValue="auto" items={[{ value: 'auto', label: '自动' }, { value: 'light', label: '浅色' }, { value: 'dark', label: '深色' }]} />
      </Section>
      <Section title="数值">
        <div className="ld-slider"><Slider aria-label="音量" value={volume} onValueChange={setVolume} /></div>
        <Stepper aria-label="份数" defaultValue={1} min={1} max={10} />
        <div className="ld-slider"><Progress aria-label="进度" value={volume / 100} /></div>
        <Spinner aria-label="加载中" />
      </Section>
      <Section title="文本">
        <Input aria-label="名称" placeholder="名称" />
        <SearchField aria-label="搜索" placeholder="搜索" />
      </Section>
      <Section title="材质与导航" stage>
        <Glass className="ld-glass">Glass</Glass>
        <Glass className="ld-glass" variant="clear">Clear</Glass>
        <Toolbar aria-label="编辑" items={[[{ label: '撤销' }, { label: '重做' }]]} />
        <TabBar aria-label="标签栏" value={tab} onValueChange={setTab} items={[{ value: 'home', label: '首页' }, { value: 'search', label: '搜索' }, { value: 'me', label: '我的' }]} />
      </Section>
      <Section title="浮层">
        <Button onClick={() => setDialog(true)}>打开对话框</Button>
        <Button onClick={() => setSheet(true)}>打开面板</Button>
        <Dialog open={dialog} onOpenChange={setDialog} title="删除文件？" description="删除后无法恢复。"
          actions={<><Button onClick={() => setDialog(false)}>取消</Button><Button variant="filled" destructive onClick={() => setDialog(false)}>删除</Button></>} />
        <Sheet open={sheet} onOpenChange={setSheet} title="底部面板">
          <p style={{ padding: '0 24px 24px', margin: 0 }}>向下拖动可关闭。</p>
        </Sheet>
      </Section>
    </>
  );
}

createRoot(document.getElementById('liquid-app')).render(<App />);
