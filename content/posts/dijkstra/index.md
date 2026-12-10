+++
title = "Dijkstra的转换"
date = 2026-12-10T20:04:51+08:00
categories = ["算法题解"]
tags = ["dijkstra"]
description = "AtCoder_abc237_e-Skiing"
draft = false
+++

这是一篇关于dijkstra算法的题解，原题目是[AtCoder_abc237_e-Skiing](https://www.luogu.com.cn/problem/AT_abc237_e)

我们来看一下题目：

## 题目描述

AtCoder 滑雪场有 N 个广场，分别为广场 1、广场 2、……、广场 N，其中广场 i 的海拔高度为 H[i]
此外，有 M 条双向坡道，每条坡道连接两个广场，第 i 条坡道连接广场 U[i] 和广场 V[i]
任意两个广场之间都可以通过若干条坡道互相到达

高桥君只能通过坡道在广场之间移动，每经过一条坡道，**快乐值**会发生变化。具体来说，当他从广场 X 通过直接连接的坡道移动到广场 Y 时，快乐值的变化如下：

- 如果广场 X 的海拔严格高于广场 Y，则快乐值增加 HX-HY。
- 如果广场 X 的海拔严格低于广场 Y，则快乐值减少 2(HY-HX)。
- 如果广场 X 和广场 Y 的海拔相等，则快乐值不变。

快乐值可以为负数。

最开始，高桥君在广场 1，快乐值为 0。他可以经过若干条（也可以一条都不经过）坡道移动，最后停留在任意一个广场。请你求出他最终可能获得的最大快乐值。

### 输入格式

输入按以下格式从标准输入读入：

> N M  
> H[1] H[2] …… H[N]  
> U[1] V[1]  
> U[2] V[2]  
> ...  
> U[M] V[M]

### 输出格式

输出一个整数，表示高桥君最终可能获得的最大快乐值

## 题目讲解

### 转为dijkstra

第一次看到这个题目，第一反应是这个题可以使用SPFA算法：

```markdown
如果h[x]>=h[y]，就有了一个边权为 h[x]-h[y]的非负权边
如果h[x]< h[y]，就有了一个边权为 2(h[x]-h[y])的负权边
因为最后要求出的是最大幸福数，那我们就可以把每一个边权取一个负数，就转化为了一个求最短路的问题
（最后结果加上一个负数就好了）
```

确实，如果不考虑时间复杂度，SPFA肯定是一个最理想的解法，但是在这道题里面，超时风险是显而易见的，所以我们在想有没有一个更加优雅的解法  
这类最短路的常见算法无非就那两种：`dijkstra`，`spfa`，spfa不行，那肯定就往**dijkstra**考虑了  
但是，由于dijkstra算法的使用条件是**无负边权**，所以我们肯定需要思考一种新的衡量指标，来构建**全都是正边权的图**

---

我们不妨令 `d[]` , `h[]` 分别代表当前点的**幸福值**和**高度**
对于一个**u->v**的边:

- 下坡：d[v]= d[u]+h[u]-h[v], 即 `d[v]+h[v]= d[u]+h[u]`
- 上坡：d[v]= dist[u]+2(h[u]-h[v]), 即 `d[v]+2h[v]= d[u]+2h[u]`

观察上面的式子，我们就可以命一个 `w[i]=d[i]+h[i]` （`w[i]= 幸福值+ 高度`）作为每一个节点的势能公式，用来计算边权，请看下方：

- 如果是下坡：w[v]=w[u], 这样我们就可以把边权视为 0
- 如果是上坡：w[v]= w[u]+(h[u]-h[v])，边权就可以视为 |h[u]-h[v]|（高度差的绝对值）

这样我们就可以愉快地使用dijstra算法了😋

### 计算到达某点幸福值

但此时就有一个问题了，如何计算到达某一点的最大幸福值呢？

回到刚才的势能：令 `w[i] = 幸福值 + 高度`

- 如果是下坡： 势能不变，`w[v]=w[u]`
- 如果是上坡： 势能净减少一个 `h[v]-h[u]`

也就是说，**往上，势能就掉；往下，势能不变**，那么到达 i 点时的 w[i]就是：

`w[i] = w[1]- 全程上坡的高度差之和`

因为起点处幸福值为 0，所以 `w[1] = h[1]`
而 dijkstra 的边权取的是 `max(0, h[v]-h[u])`，即下坡为 0、上坡正好是高度差
所以跑出来的 `dist[i]` 就是**起点到 i 的最小「上坡高度差之和」**

把它代回去，就得到：
`w[i] = h[1]- dist[i]`

又因为 `w[i]= 幸福值[i]+ h[i]`，移项一下我们就得到了幸福值：

`幸福值[i]= h[1]- h[i]- dist[i]`

对固定的终点 i，`h[1]`、`h[i]` 都是定值，想让幸福值最大就得让 `dist[i]` 最小
而 dijkstra 给出的本来就是最小值，所以最后把所有点扫一遍取 max 就行了
（其实这个公式画个图也可以试出来的😋）

## AC代码

```cpp
#include<iostream>
#include<queue>
#include<cstring>
using namespace std;

typedef long long ll;
typedef pair<ll, int> pil;
const int N= 200010;
int n, m;
int e[N*2], nxt[N*2], hd[N], idx;
ll h[N], w[N*2], dist[N];
bool sr[N];
priority_queue<pil, vector<pil>, greater<pil>> pq;

void add(int a, int b){
    // 如果是下坡，则设为0，否则设为他们高差的绝对值
    e[idx]= b, nxt[idx]= hd[a], hd[a]= idx, 
    w[idx++]= max(ll(0), h[b]-h[a]);

    e[idx]= a, nxt[idx]= hd[b], hd[b]= idx, 
    w[idx++]= max(ll(0), h[a]-h[b]);
}

void dij(){
    dist[1]= 0;
    pq.push({0, 1});

    while(!pq.empty()){
        auto t= pq.top();
        pq.pop();

        ll dis= t.first;
        int p= t.second;
        if(sr[p]) continue;
        sr[p]= 1;

        for(int i=hd[p]; i!=-1; i=nxt[i]){
            int j= e[i]; // 邻节点
            if(dist[p]+ w[i]< dist[j]){
                dist[j]= dist[p]+ w[i];
                pq.push({dist[j], j});
            }
        }
    }
}

int main(){
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    memset(hd, -1, sizeof(hd));
    memset(dist, 0x3f, sizeof(dist));
    cin>> n>> m;
    for(int i=1; i<=n; ++i){
        cin>> h[i];
    }
    for(int i=1; i<=m; ++i){
        int a, b;
        cin>> a>> b;
        add(a, b);
    }
    dij();

    ll re= 0;
    for(int i=1; i<=n; ++i){
        ll t= h[1]- h[i]- dist[i];
        re= max(re, t);
    }
    cout<< re;
}
```
