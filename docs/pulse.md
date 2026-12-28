# 冠捷脉冲竞技

沿用 [Three.js](https://threejs.org/docs/pages/Raycaster.html) 与现有街区生成器，复用车库 WebGL 上下文。对比 [Babylon.js 群体导航](https://doc.babylonjs.com/features/featuresDeepDive/crowdNavigation/)，后者适合需要导航网格、多层坡道和大批代理的场景，但迁移材质、实例批次和场景需要额外工作。本次只有平地和静态矩形掩体，使用 Three.Ray 对解析包围盒求最近交点，视线与移动共享掩体数据，按角色半径扩张障碍，用角点可见图绕行。装饰网格不参与寻路，未来开放楼层需要更换此模型。

参考[街角照片](https://www.bj-gjds.cn/images/0loupantu/2.jpg)的蓝玻璃斜交网格、黑色竖牌、双臂灯笼、路侧树和隔离栏，[入口照片](https://www.bj-gjds.cn/images/0loupantu/3.jpg)的金属旋转门和边门。按 blocks.json 楼体长边约 71 游戏米校准。沿用 [凯德太阳宫](https://www.capitaland.com/cn/zh/shop/malls-listing/capitamalltaiyanggong.html)及 [README 街拍记录](../README.md#太阳宫南街实拍修订) 中的商场转角、商铺、地铁 C 口与过街关系，保留为远景，不把南街商铺搬到大厦门口。地图数据 © OpenStreetMap contributors，许可和原始范围见 README。

仅外部公共街景观感复原，未嵌入照片、视频或全景。树种、路宽、车位、广告及天际线均为近似。场地内移除隔离栏和交通，加入虚构能量设备和比赛边线。无室内、安保或现实战术模拟。

[北京地铁站点资料](https://www.bjsubway.com/station/xltcx/line10/2013-08-26/185.html?sk=1)可核对太阳宫站 C 口在东南侧。凯德官网可核对太阳宫中路 12 号与路口关系。远景中商户招牌沿用仓库的地图点位和街拍记录，未逐店核实营业现状。竞技区两端斑马线为游戏边界提示，路面标线、停车带和树距为手工安排。
