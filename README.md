# 海尔 3ES3C Argon 后台

这是给海尔 3ES3C 换的 Argon 风格后台，实机是 K318 平台，固件版本为 `M23L_V1.2_XP_FM_HAIER_3ES3C_C19P002`。安装时不会刷写固件，而是把新页面放在 userdata，再用 bind mount 挂到原来的 Web 目录；不喜欢可以随时卸载，原后台还在。

页面直接调用机器原有的 GoAhead 接口，没有另外起一套服务。状态、网络、短信、Wi-Fi、APN、频段和系统设置都放进了同一套界面。

## 截图

![状态概览](docs/overview.png)

![登录页](docs/login.png)

## 已验证设备

| 项目 | 实机信息 |
|---|---|
| 产品型号 | `HAIER_3ES3C` |
| 平台 | `K318` |
| 固件 | `M23L_V1.2_XP_FM_HAIER_3ES3C_C19P002` |
| 架构与内核 | ARMv7 / `3.4.110-rt140` |
| Web 服务 | GoAhead `Demo-Webs` |

只在这台机器上测过，其他 ZTE 方案的 MIFI 可能能用，没试过。

## 安装

电脑需要装好 `adb`，设备需要能进入 root shell。下载并解压 Release 后，在目录里运行：

```sh
./install.sh
```

安装器会把文件传到 `/mnt/userdata/argon`，保留上一版，然后把新页面挂到 `/etc_ro/web`。运行状态写在 tmpfs，不会每五秒往 JFFS2 写一次。安装完成后打开 `http://192.168.0.1/`。

## 回滚

恢复原后台：

```sh
./uninstall.sh
```

连同上传的文件一起清掉：

```sh
./uninstall.sh --purge
```

## 开机自动挂载

普通安装重启后会回到原后台。需要每次开机自动挂载时执行：

```sh
adb shell 'sh /mnt/userdata/argon/enable-boot-hook.sh'
```

关闭自动挂载：

```sh
adb shell 'sh /mnt/userdata/argon/disable-boot-hook.sh'
```

这两个脚本会保存 `path_sh`，重启后实测有效。

## 已知问题 / 注意事项

系统信息从 `/proc` 和 `nv` 读取，蜂窝网络数据走原厂 goform 接口；原厂客户端列表不带 IP 时，会按 MAC 从 ARP 表里补。不同固件的字段名和返回格式可能不一样，遇到空值要先对照原后台返回的数据。

这版固件的 `/proc/loadavg` 经常在 37 左右，主要是基带和驱动线程长期处在 D 状态，不等于 CPU 跑满；看负载时可以一起看页面里的 CPU 使用率。

原厂客户端列表只给主机名和 MAC。设备刚连上或 ARP 记录过期时，IP 一栏可能暂时显示为 `—`。

别把管理页暴露到公网。AT 命令、锁小区和修改 IMEI 都会直接改设备，执行前先确认参数。

## 许可证

项目使用 Apache License 2.0，见 `LICENSE`。Argon 相关资源的上游许可和署名见 `ARGON-LICENSE` 与 `NOTICE`。

有问题直接开 Issue，别贴密码和 IMEI。
