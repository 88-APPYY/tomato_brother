# 调试说明

## 问题：点击"同步连接"按钮无反应

### 调试步骤

1. **打开浏览器开发者工具**
   - Chrome/Edge: 按 F12 或 Ctrl+Shift+I
   - Firefox: 按 F12
   - Safari: Cmd+Option+I (Mac)

2. **切换到 Console（控制台）标签**

3. **刷新页面**

4. **查看控制台输出**
   
   应该看到以下日志：
   ```
   脚本加载完成
   页面加载完成，开始初始化游戏...
   游戏初始化开始...
   Canvas元素: <canvas>
   Canvas上下文: CanvasRenderingContext2D
   开始按钮: <button>
   开始游戏循环...
   游戏初始化完成！
   游戏对象已创建
   ```

5. **点击"同步连接"按钮**
   
   应该看到：
   ```
   开始按钮被点击！
   音频管理器初始化...
   音频上下文创建成功，状态: running
   开始波次: 1
   波次开始完成，状态: playing
   ```

### 可能的错误及解决方案

#### 错误1: 找不到元素
```
Cannot read property 'onclick' of null
```
**原因**: HTML元素ID不匹配或元素不存在
**解决**: 检查HTML中是否有 id="start-btn" 的按钮

#### 错误2: Canvas相关错误
```
Cannot read property 'getContext' of null
```
**原因**: Canvas元素未找到
**解决**: 检查HTML中是否有 id="gameCanvas" 的canvas元素

#### 错误3: 音频上下文错误
```
The AudioContext was not allowed to start
```
**原因**: 浏览器安全策略，需要用户交互才能启动音频
**解决**: 这是正常的，音频会在点击按钮后启动

#### 错误4: 函数未定义
```
createWeapon is not a function
```
**原因**: 函数定义顺序问题或语法错误
**解决**: 检查JavaScript代码是否有语法错误

### 快速测试

如果主文件有问题，可以先测试 `test.html` 文件：

1. 在浏览器中打开 `test.html`
2. 点击"测试按钮"
3. 如果显示"按钮工作正常！"，说明浏览器环境正常

### 常见浏览器问题

#### Chrome/Edge
- 确保允许JavaScript运行
- 检查是否有扩展程序阻止脚本

#### Firefox
- 检查隐私设置
- 确保没有启用严格的跟踪保护

#### Safari
- 检查是否允许弹出窗口和重定向
- 确保JavaScript已启用

### 文件完整性检查

运行以下命令检查文件是否完整：

```bash
# Windows PowerShell
Get-Content tomato_brother.html | Measure-Object -Line

# 应该显示大约 1470+ 行
```

### 如果仍然无法解决

请提供以下信息：

1. 浏览器类型和版本
2. 操作系统
3. 控制台中的完整错误信息
4. 是否有任何警告信息

### 临时解决方案

如果问题持续，可以尝试：

1. **清除浏览器缓存**
   - Ctrl+Shift+Delete
   - 清除缓存和Cookie

2. **使用无痕/隐私模式**
   - Chrome: Ctrl+Shift+N
   - Firefox: Ctrl+Shift+P

3. **尝试其他浏览器**
   - 如果在Chrome不工作，试试Firefox
   - 如果在Firefox不工作，试试Chrome

4. **本地服务器运行**
   ```bash
   # Python 3
   python -m http.server 8000
   
   # 然后访问 http://localhost:8000/tomato_brother.html
   ```

### 联系支持

如果以上方法都无法解决，请提供：
- 浏览器控制台的截图
- 完整的错误信息
- 浏览器和操作系统版本
