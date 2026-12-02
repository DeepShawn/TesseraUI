// LiquidUI 组件展示：platforms/web/liquid/src 里的 Vue 组件，由 scripts/build-liquid.mjs 打包成 demo/liquid-demo.js。
import { createApp, defineComponent, ref, type VNodeChild } from 'vue';
import {
  Button, Checkbox, Dialog, Glass, Input, Menu, Progress, RadioGroup, SearchField,
  SegmentedControl, Sheet, Slider, Spinner, Stepper, Switch, TabBar, Toolbar,
} from 'liquid-ui';

function section(title: string, children: VNodeChild) {
  return (
    <section class="ld-section">
      <h2 class="ts-overline">{title}</h2>
      <div class="ld-row">{children}</div>
    </section>
  );
}

const App = defineComponent({
  name: 'LiquidDemo',
  setup() {
    const volume = ref(40);
    const dialog = ref(false);
    const sheet = ref(false);
    const tab = ref('home');
    return () => (
      <>
        <section class="ld-section">
          <h2 class="ts-overline">液态玻璃与导航</h2>
          <div class="glass-stage">
            <img class="glass-stage-backdrop" src="liquid-backdrop.webp" data-glisse-backdrop="" alt="" />
            <TabBar class="glass-stage-navigation" aria-label="标签栏" value={tab.value} onValueChange={(next: string) => (tab.value = next)} items={[{ value: 'home', label: '首页' }, { value: 'search', label: '搜索' }, { value: 'me', label: '我的' }]} />
            <div class="glass-stage-content">
              <Glass class="glass-preview-sample" variant="regular">
                <strong>Liquid Glass</strong>
              </Glass>
              <Toolbar aria-label="编辑" items={[[{ label: '撤销' }, { label: '重做' }]]} />
            </div>
          </div>
        </section>
        {section('操作', <>
          <Button variant="filled">继续</Button>
          <Button>取消</Button>
          <Button destructive>删除</Button>
          <Button loading>保存中</Button>
          <Menu aria-label="更多" items={[{ label: '复制' }, { label: '分享' }, 'separator', { label: '删除', destructive: true }]} />
        </>)}
        {section('选择', <>
          <Switch aria-label="Wi-Fi" defaultChecked />
          <Switch aria-label="蓝牙" />
          <label class="ld-check"><Checkbox defaultChecked /> 显示隐藏文件</label>
          <SegmentedControl aria-label="范围" defaultValue="week" items={[{ value: 'day', label: '日' }, { value: 'week', label: '周' }, { value: 'month', label: '月' }]} />
          <RadioGroup aria-label="外观" orientation="horizontal" defaultValue="auto" items={[{ value: 'auto', label: '自动' }, { value: 'light', label: '浅色' }, { value: 'dark', label: '深色' }]} />
        </>)}
        {section('数值', <>
          <div class="ld-slider"><Slider aria-label="音量" value={volume.value} onValueChange={(next: number) => (volume.value = next)} /></div>
          <Stepper aria-label="份数" defaultValue={1} min={1} max={10} />
          <div class="ld-slider"><Progress aria-label="进度" value={volume.value / 100} /></div>
          <Spinner aria-label="加载中" />
        </>)}
        {section('文本', <>
          <Input aria-label="名称" placeholder="名称" />
          <SearchField aria-label="搜索" placeholder="搜索" />
        </>)}
        {section('浮层', <>
          <Button onClick={() => (dialog.value = true)}>打开对话框</Button>
          <Button onClick={() => (sheet.value = true)}>打开面板</Button>
          <Dialog open={dialog.value} onOpenChange={(next: boolean) => (dialog.value = next)} title="删除文件？" description="删除后无法恢复。"
            actions={<><Button onClick={() => (dialog.value = false)}>取消</Button><Button variant="filled" destructive onClick={() => (dialog.value = false)}>删除</Button></>} />
          <Sheet open={sheet.value} onOpenChange={(next: boolean) => (sheet.value = next)} title="底部面板">
            <p style="padding: 0 24px 24px; margin: 0">向下拖动可关闭。</p>
          </Sheet>
        </>)}
      </>
    );
  },
});

createApp(App).mount('#liquid-app');
