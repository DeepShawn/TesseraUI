// The LiquidUI path renders upstream components, never CSS-lookalike .ts-* controls.
import { createApp, defineComponent, onBeforeUnmount, ref, watch, type VNodeChild } from 'vue';
import {
  Button, Checkbox, Dialog, Glass, Input, Menu, Modal, Progress, RadioGroup,
  SearchField, SegmentedControl, Select, Sheet, Slider, Spinner, Stepper, Switch, TabBar, Toolbar,
} from 'liquid-ui';
import Tessera from 'tessera-runtime';
import { readMaterial, saveMaterial, watchMaterial } from '../preview-material.js';
import FusionShowcase from './FusionShowcase';

function section(title: string, children: VNodeChild) {
  return <section class="ld-section"><h2>{title}</h2><div class="ld-row">{children}</div></section>;
}

const App = defineComponent({
  name: 'LiquidDemo',
  setup() {
    const query = new URLSearchParams(location.search);
    const design = ref(query.get('design') === 'fusion' ? 'fusion' : 'liquid');
    const theme = ref(query.get('theme') === 'dark' ? 'dark' : query.get('theme') === 'light' ? 'light' : 'system');
    const requestedMaterial = query.get('material');
    const material = ref(['solid', 'glass', 'liquid-glass'].includes(requestedMaterial ?? '') ? requestedMaterial! : readMaterial() ?? 'liquid-glass');
    const settings = ref(location.hash === '#settings');
    const volume = ref(40), wifi = ref(true), bluetooth = ref(false), range = ref('week'), tab = ref('home');
    const dialog = ref(false), sheet = ref(false), saved = ref(''), name = ref('');
    const applyMaterial = () => {
      document.documentElement.dataset.glisseRefraction = material.value === 'liquid-glass' ? 'on' : 'off';
      Tessera.setMaterial(material.value);
    };
    watch(design, value => {
      Tessera.setDesign(value, { material: material.value });
      document.title = `${value === 'fusion' ? '釉光结合版' : 'LiquidUI'} · TesseraUI`;
      const url = new URL(location.href); url.searchParams.set('design', value);
      history.replaceState(null, '', url);
    }, { immediate: true, flush: 'sync' });
    watch(theme, value => Tessera.setTheme(value), { immediate: true });
    watch(material, applyMaterial, { immediate: true, flush: 'sync' });
    const stop = watchMaterial(value => { material.value = value ?? 'liquid-glass'; });
    onBeforeUnmount(stop);
    const chooseMaterial = (value: string) => { material.value = value; saveMaterial(value); };
    const notify = (message: string) => { saved.value = message; };
    return () => <>
      <header class="ld-header">
        <div class="ld-brand"><strong>{design.value === 'fusion' ? 'Tessera × Liquid' : 'LiquidUI'}</strong><a href="index.html">TesseraUI</a></div>
        <div class="ld-controls">
          <SegmentedControl aria-label="风格" value={design.value} onValueChange={value => design.value = value} items={[{ value: 'liquid', label: 'LiquidUI' }, { value: 'fusion', label: '结合版' }]} />
          <Select aria-label="主题" size="md" value={theme.value} onValueChange={value => theme.value = value} items={[{ value: 'system', label: '跟随系统' }, { value: 'light', label: '浅色' }, { value: 'dark', label: '深色' }]} />
          <Button size="md" aria-haspopup="dialog" onClick={() => settings.value = true}>设置</Button>
        </div>
      </header>
      <main class="ld-main">
        {design.value === 'fusion' ? <FusionShowcase /> : <>
          <div class="ld-intro"><div><p class="ld-kicker">DEEPSHAWN / LIQUIDUI</p><h1>Light. Liquid. Alive.</h1><p>轻触、拖动，看光线流过边缘。原生 Vue 控件，保留 LiquidUI 的每一处折射与回弹。</p></div><a class="ld-upstream" href="https://github.com/DeepShawn/LiquidUI/tree/090f183fa66b402f2f81c982d01dfd476d49f16e" target="_blank" rel="noreferrer">查看上游 ↗</a></div>
          <section class="glass-stage ld-stage" aria-label="液态玻璃与导航">
            <img class="glass-stage-backdrop" src="liquid-upstream-backdrop.webp" data-glisse-backdrop="" alt="" />
            <TabBar class="glass-stage-navigation" aria-label="标签栏" value={tab.value} onValueChange={value => tab.value = value} items={[{ value: 'home', label: '首页' }, { value: 'search', label: '搜索' }, { value: 'me', label: '我的' }]} />
            <div class="glass-stage-content">
              <Glass class="glass-preview-sample" variant="regular"><strong>Liquid Glass</strong><p>光随指尖，流动自如。</p></Glass>
              <Toolbar aria-label="编辑" items={[[{ label: '撤销', onSelect: () => notify('已撤销示例操作') }, { label: '重做', onSelect: () => notify('已重做示例操作') }]]} />
            </div>
          </section>
          <div class="ld-gallery">
            {section('01 / 操作', <><Button variant="filled" onClick={() => notify('已继续')}>继续</Button><Button onClick={() => notify('已取消')}>取消</Button><Button destructive onClick={() => dialog.value = true}>删除</Button><Button loading>保存中</Button><Menu aria-label="更多" items={[{ label: '复制', onSelect: () => notify('已复制示例') }, { label: '分享', onSelect: () => notify('分享示例已选中') }, 'separator', { label: '删除', destructive: true, onSelect: () => dialog.value = true }]} /></>)}
            {section('02 / 选择', <><label class="ld-check"><Switch aria-label="Wi-Fi" checked={wifi.value} onCheckedChange={value => wifi.value = value} />Wi-Fi</label><label class="ld-check"><Switch aria-label="蓝牙" checked={bluetooth.value} onCheckedChange={value => bluetooth.value = value} />蓝牙</label><label class="ld-check"><Checkbox defaultChecked />显示隐藏文件</label><SegmentedControl aria-label="范围" value={range.value} onValueChange={value => range.value = value} items={[{ value: 'day', label: '日' }, { value: 'week', label: '周' }, { value: 'month', label: '月' }]} /><RadioGroup aria-label="外观" orientation="horizontal" defaultValue="auto" items={[{ value: 'auto', label: '自动' }, { value: 'light', label: '浅色' }, { value: 'dark', label: '深色' }]} /></>)}
            {section('03 / 数值', <><div class="ld-slider"><Slider aria-label="音量" value={volume.value} onValueChange={value => volume.value = value} /></div><Stepper aria-label="份数" defaultValue={1} min={1} max={10} /><div class="ld-slider"><Progress aria-label="进度" value={volume.value / 100} /></div><Spinner aria-label="加载中" /></>)}
            {section('04 / 文本', <><label class="ld-field"><span>名称</span><Input aria-label="名称" placeholder="给灵感起个名字" value={name.value} onValueChange={value => name.value = value} /></label><SearchField aria-label="搜索" placeholder="搜索组件" /></>)}
            {section('05 / 浮层', <><Button onClick={() => dialog.value = true}>打开对话框</Button><Button onClick={() => sheet.value = true}>打开面板</Button></>)}
          </div>
          <p class="ld-feedback" role="status" aria-live="polite">{saved.value || `音量 ${volume.value}% · Wi-Fi ${wifi.value ? '已开启' : '已关闭'}`}</p>
        </>}
        <footer class="ld-footer"><span>三种风格，同一套无障碍偏好。</span><div><a href="index.html">TesseraUI</a> · <a href="../app/">打开应用</a> · <a href="https://github.com/wd-fz/TesseraUI">源码</a></div></footer>
      </main>
      <Modal id="settings" class="ld-settings" open={settings.value} onOpenChange={value => settings.value = value} title="设置" footer={<Button variant="filled" onClick={() => settings.value = false}>完成</Button>}>
        <div class="ld-settings-content"><label for="material">材质</label><Select id="material" aria-describedby="material-energy" value={material.value} onValueChange={chooseMaterial} items={[{ value: 'solid', label: '实色' }, { value: 'glass', label: '毛玻璃' }, { value: 'liquid-glass', label: '液态玻璃' }]} /><p id="material-energy">液态玻璃会实时计算背景折射，可能增加 GPU 负载和耗电。省电时可切回实色。</p></div>
      </Modal>
      <Dialog open={dialog.value} onOpenChange={value => dialog.value = value} title="删除文件？" description="这是一个示例，不会删除真实文件。" actions={<><Button onClick={() => dialog.value = false}>取消</Button><Button variant="filled" destructive onClick={() => { dialog.value = false; notify('示例文件已删除'); }}>删除</Button></>} />
      <Sheet open={sheet.value} onOpenChange={value => sheet.value = value} title="底部面板"><p style="padding: 0 24px 24px; margin: 0">向下拖动可关闭。</p></Sheet>
    </>;
  },
});
createApp(App).mount('#liquid-app');
