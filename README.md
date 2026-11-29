# HAIER 3ES3C LuCI Argon 后台

这是为当前 GoAhead / WIFIAdmin CPE 重写的轻量管理后台。界面参考上游 `luci-theme-argon` 的真实 LuCI 结构与视觉，不依赖 Vue、CDN 或外部字体。

> A dependency-free GoAhead CPE administration UI styled after LuCI Argon. This is **not** an OpenWrt LuCI theme package; it is a standalone frontend for the device APIs documented in this repository.

当前版本：`2.0.2`

参考版本：`jerrykuku/luci-theme-argon` commit `5d6a6e8b86ea9aee0f3cbb9637f9140414153a45`（2026-11-24）。上游许可见 `ARGON-LICENSE`。

## 已验证机型

| 项目 | 实机值 |
|---|---|
| 产品型号 | `HAIER_3ES3C` |
| 平台标识 | `K318` |
| 固件版本 | `M23L_V1.2_XP_FM_HAIER_3ES3C_C19P002` |
| 架构 | ARMv7 |
| 内核 | `3.4.110-rt140` |
| Web 服务 | GoAhead `Demo-Webs` |

目前仅对上述机型与固件完成全路由、数据映射、回滚和真实重启验证。其他使用相似 GoAhead / ZTE MIFI 接口的 CPE 可能具备适配基础，但在取得运行时证据前不声明兼容。

## 特点

- 无构建步骤、无 CDN、无第三方运行时依赖
- 沿用设备原生 GoAhead `goform` 接口
- 可回滚的 bind mount 部署，不改写原厂 rootfs
- `/proc`、`nv`、ARP 与基带数据来源分层展示
- 桌面、移动端和中性炭灰暗色模式
- 可选且可撤销的开机自动挂载

## 界面结构

- 固定 LuCI 分组侧边栏：状态、网络、系统
- 简洁标题栏：当前页面、主机名、亮/暗色、登出
- LuCI `cbi-section` 式信息表与表单行
- 状态 > 概览：系统、蜂窝网络、LAN / DHCP 客户端、实时流量图
- 中性炭灰暗色模式；登录页单独使用 Argon 背景图
- 桌面与移动端响应式布局

## 管理功能

- 客户端与短信
- Wi-Fi 基本设置、性能与射频参数
- 蜂窝接口、SIM、APN、频段与小区
- LAN、DHCP、DNS、流量限额与校准
- 时间、密码、设备参数与系统维护
- AT 命令诊断

## 概览数据来源

- 系统、内核、运行时间、CPU、负载、内存：`/proc`、`uname` 与设备 `nv`
- 蜂窝、信号、小区、WAN 与流量计数：设备原生 GoAhead / 基带接口
- 驻留频段：独立 `GET_RESIDE_BAND` 请求
- 客户端名称与 MAC：设备原生客户端列表；IPv4 在缺失时按 MAC 从 `/proc/net/arp` 补齐

“平均负载”保留 Linux `/proc/loadavg` 原始值，不把它冒充 CPU 百分比；CPU 使用率由 `/proc/stat` 相邻采样计算。信号正负号沿用原厂前端的字段解释。

## 安装（可回滚预览）

主机需要 `adb`，设备需以 root shell 连接：

```sh
./install.sh
```

安装器会：

1. 上传到 `/mnt/userdata/argon/app.new`；
2. 保留上一版为 `app.prev`；
3. 用 bind mount 将新目录挂到 `/etc_ro/web`；
4. 在 `/tmp` 每 5 秒生成只读运行状态 JSON，经同源静态路径提供给概览页；
5. 验证挂载、页面和状态数据。

运行状态文件仅写入 tmpfs，不会周期性写入容量有限的 JFFS2。预览安装不写入 `mtd4`，也不修改原 squashfs。

访问：`http://192.168.0.1/`

## 回滚

```sh
./uninstall.sh
```

这会停止运行状态助手、卸载新 Web 根目录并恢复原后台。彻底清理预览文件：

```sh
./uninstall.sh --purge
```

## 开机自动挂载（可选）

标准预览安装不改启动配置；重启后原后台恢复。需要可逆的开机自动挂载时：

```sh
adb shell 'sh /mnt/userdata/argon/enable-boot-hook.sh'
```

关闭：

```sh
adb shell 'sh /mnt/userdata/argon/disable-boot-hook.sh'
```

启用与禁用脚本都会执行 `nv save`，确保 `path_sh` 在真实设备重启后保持一致。

## 开发

前端文件位于 `app/`，直接使用原生 HTML、CSS 与 JavaScript：

```sh
node --check app/app.js
for file in *.sh device/*.sh; do sh -n "$file"; done
shasum -a 256 -c SHA256SUMS
```

设备 API 与字段可能随厂商固件变化。新增适配时，请保留原字段名称，并在界面或文档中说明数据来源。

## 安全说明

- 管理页面及 `/runtime/status.json` 应仅在可信 LAN 内开放。
- AT、小区锁、IMEI、重启和恢复出厂等操作会直接作用于设备。
- 仓库与发布包不包含设备密码、IMEI、IMSI、MAC、客户端名称或公网地址。

安全问题请按 `SECURITY.md` 提交，不要在公开 Issue 中附带设备凭据或完整诊断包。

## 许可证

项目以 Apache License 2.0 发布，详见 `LICENSE`。Argon 相关视觉资源与上游署名见 `NOTICE` 和 `ARGON-LICENSE`。

## 已验证环境

- ARMv7 / Linux 3.4.110-rt / GoAhead `Demo-Webs`
- Web 根：`/etc_ro/web`
- 可写分区：`/mnt/userdata`（JFFS2）
- API：`/goform/goform_get_cmd_process`、`/goform/goform_set_cmd_process`
- 运行状态：`/tmp/argon-runtime/status.json`（页面路径 `/runtime/status.json`）
