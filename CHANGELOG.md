# Changelog

## 2.0.2 — 2026-11-29

- 首次公开发布。
- 为 `HAIER_3ES3C` / `K318` 重写 LuCI Argon 风格管理后台。
- 覆盖状态、客户端、短信、蜂窝、Wi-Fi、APN、频段、小区、DHCP、DNS、流量、系统和诊断页面。
- 系统数据接入 `/proc`、`uname` 与 `nv`；蜂窝数据接入 GoAhead / 基带接口。
- 修正 RSRQ 符号、驻留频段独立请求和 ARP 客户端 IPv4 映射。
- 增加可回滚 bind mount 安装器、tmpfs 状态采样和可选开机自动挂载。
- 修正开机钩子 `nv save` 持久化，并完成真实设备重启验证。
