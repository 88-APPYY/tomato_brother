# 故障排除指南

## 问题：点击"同步连接"按钮无反应

### 第一步：测试简化版本

1. 打开 `tomato_simple.html` 文件
2. 如果这个文件能正常工作，说明浏览器环境正常
3. 如果这个也不工作，说明可能是浏览器设置问题

### 第二步：检查浏览器控制台

1. **打开开发者工具**
   - Windows: 按 `F12` 或 `Ctrl+Shift+I`
   - Mac: 按 `Cmd+Option+I`

2. **切换到 Console 标签**

3. **刷新页面**

4. **查看是否有红色错误信息**

### 常见错误及解决方案

#### 错误 1: "Cannot read property 'onclick' of null"
```javascript
Uncaught TypeError: Cannot read property 'onclick' of null
```

**原因**: 找不到按钮元素

**解决方案**:
- 确保文件完整下载
- 检查文件编码是否为 UTF-8
- 尝试重新下载文件

#### 错误 2: "AudioContext was not allowed to start"
```javascript
The AudioContext was not allowed to start. It must be resumed (or created) after a user gesture on the page.
```

**原因**: 浏览器安全策略

**解决方案**:
- 这是正常的警告，不影响游戏
- 音频会在点击按钮后自动启动

#### 错误 3: 没有任何错误，但按钮不响应

**可能原因**:
1. CSS 样式问题导致按钮被遮挡
2. JavaScript 事件监听器未正确绑定
3. 浏览器扩展干扰

**解决方案**:
1. 尝试在控制台手动执行:
   ```javascript
   game.startWave()
   ```
2. 禁用所有浏览器扩展
3. 使用无痕模式打开

### 第三步：手动测试

在浏览器控制台中依次输入以下命令：

```javascript
// 1. 检查游戏对象是否存在
console.log(game);

// 2. 检查按钮是否存在
console.log(document.getElementById('start-btn'));

// 3. 手动触发开始
game.startWave();
```

### 第四步：浏览器兼容性

#### 推荐浏览器
- ✅ Chrome 90+
- ✅ Edge 90+
- ✅ Firefox 88+
- ✅ Safari 14+

#### 不支持的浏览器
- ❌ Internet Explorer (任何版本)
- ❌ 旧版本浏览器

### 第五步：文件完整性检查

#### Windows PowerShell
```powershell
Get-Content tomato_brother.html | Measure-Object -Line
# 应该显示约 1470+ 行

Get-FileHash tomato_brother.html -Algorithm MD5
# 检查文件是否损坏
```

#### Linux/Mac Terminal
```bash
wc -l tomato_brother.html
# 应该显示约 1470+ 行

md5sum tomato_brother.html
# 检查文件是否损坏
```

### 第六步：清除缓存

1. **Chrome/Edge**
   - 按 `Ctrl+Shift+Delete`
   - 选择"缓存的图片和文件"
   - 点击"清除数据"

2. **Firefox**
   - 按 `Ctrl+Shift+Delete`
   - 选择"缓存"
   - 点击"立即清除"

3. **Safari**
   - 菜单 > 偏好设置 > 高级
   - 勾选"在菜单栏中显示开发菜单"
   - 开发 > 清空缓存

### 第七步：使用本地服务器

有时直接打开 HTML 文件会有限制，使用本地服务器可以解决：

#### Python 3
```bash
python -m http.server 8000
```
然后访问: http://localhost:8000/tomato_brother.html

#### Node.js (需要安装 http-server)
```bash
npx http-server -p 8000
```
然后访问: http://localhost:8000/tomato_brother.html

#### PHP
```bash
php -S localhost:8000
```
然后访问: http://localhost:8000/tomato_brother.html

### 调试版本说明

当前版本已添加详细的控制台日志，正常情况下应该看到：

```
脚本加载完成
页面加载完成，开始初始化游戏...
游戏初始化开始...
Canvas元素: <canvas id="gameCanvas">
Canvas上下文: CanvasRenderingContext2D {...}
开始按钮: <button id="start-btn">
开始游戏循环...
游戏初始化完成！
游戏对象已创建
```

点击按钮后应该看到：

```
开始按钮被点击！
音频管理器初始化...
音频上下文创建成功，状态: running
开始波次: 1
波次开始完成，状态: playing
```

### 如果问题仍未解决

请提供以下信息以便进一步诊断：

1. **浏览器信息**
   - 浏览器名称和版本
   - 操作系统

2. **控制台输出**
   - 完整的控制台日志
   - 任何错误或警告信息

3. **测试结果**
   - `tomato_simple.html` 是否能正常工作
   - `test.html` 是否能正常工作

4. **其他信息**
   - 是否使用了浏览器扩展
   - 是否有防火墙或安全软件
   - 文件是从哪里获取的

### 快速解决方案总结

1. ✅ 先测试 `tomato_simple.html`
2. ✅ 检查浏览器控制台错误
3. ✅ 清除浏览器缓存
4. ✅ 使用无痕模式
5. ✅ 尝试其他浏览器
6. ✅ 使用本地服务器运行
7. ✅ 禁用浏览器扩展

### 联系支持

如果以上所有方法都无法解决问题，请：

1. 截图浏览器控制台的完整输出
2. 说明使用的浏览器和操作系统
3. 描述具体的操作步骤和现象
