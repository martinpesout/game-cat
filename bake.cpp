#include <algorithm>
#include <atomic>
#include <cmath>
#include <cstdio>
#include <thread>
#include <vector>
using namespace std;
using V=float __attribute__((ext_vector_type(3)));
V lo(V a,V b){return a<b?a:b;}
V hi(V a,V b){return a>b?a:b;}
float dot(V a,V b){V c=a*b;return c.x+c.y+c.z;}
V unit(V a){return a/sqrtf(dot(a,a));}
struct Box{V l,h,c;};
vector<Box> blocks;
struct Node{V l,h;int first,end,left=-1,right=-1;};
vector<Node> nodes;
int build(int a,int b){
 V l=1e6f,h=-1e6f;
 for(int i=a;i<b;i++){l=lo(l,blocks[i].l);h=hi(h,blocks[i].h);}
 int id=nodes.size();nodes.push_back({l,h,a,b});
 if(b-a>3){
 V e=h-l;int k=e.x>e.y?0:1;if(e.z>e[k])k=2;
 int m=(a+b)/2;
 nth_element(blocks.begin()+a,blocks.begin()+m,blocks.begin()+b,[k](Box p,Box q){return (p.l+p.h)[k]<(q.l+q.h)[k];});
 int u=build(a,m),v=build(m,b);nodes[id].left=u;nodes[id].right=v;
 }
 return id;
}
float slab(V l,V h,V p,V inv,V& near){
 V a=(l-p)*inv,b=(h-p)*inv;near=lo(a,b);V f=hi(a,b);
 float t=max({near.x,near.y,near.z});
 return min({f.x,f.y,f.z})>=max(t,.0001f)?t:1e7f;
}
struct Hit{float t=1e5;int id=-1;V n;};
void trace(int i,V p,V inv,Hit& hit){
 auto &b=nodes[i];V a;
 if(slab(b.l,b.h,p,inv,a)>=hit.t)return;
 if(b.left>=0){trace(b.left,p,inv,hit);trace(b.right,p,inv,hit);return;}
 for(int j=b.first;j<b.end;j++){
 float t=slab(blocks[j].l,blocks[j].h,p,inv,a);
 if(t>.0001f&&t<hit.t){
 int k=a.x==t?0:a.y==t?1:2;
 hit.t=t;hit.id=j;hit.n=0.f;hit.n[k]=inv[k]>0?-1:1;
 }}
}
thread_local unsigned seed;
float rng(){seed=1664525*seed+1013904223;return (seed>>8)*0x1p-24f;}
V sampleRay(V p,V n){
 V weight=1.f,r=0.f,sun=unit(V{.48,.38,-1});
 for(int i=0;i<=5;i++){
 float z=2*rng()-1,a=rng()*6.283185f,s=sqrtf(1-z*z);
 V d=unit(n+V{s*cosf(a),z,s*sinf(a)});
 Hit h;trace(0,p,1.f/d,h);
 if(h.id<0)return r+weight*V{.59,.72,.91}*(.58f+.42f*max(0.f,d.y));
 if(i==5)break;
 p+=d*h.t+h.n*.001f;n=h.n;weight*=blocks[h.id].c;
 if(dot(n,sun)>0){
 Hit shadow;trace(0,p,1.f/sun,shadow);
 if(shadow.id<0)r+=weight*dot(n,sun)*V{2.6,1.66,.78};
 }
 }
 return r;
}
int main(){
 float x,y,z,w,h,d,r,g,b;
 while(scanf("%f%f%f%f%f%f%f%f%f",&x,&y,&z,&w,&h,&d,&r,&g,&b)==9){
 V p{x,y,z},e=V{w,h,d}*.5f;blocks.push_back({p-e,p+e,{r,g,b}});
 }
 build(0,blocks.size());
 constexpr int floorCount=144*240,count=floorCount+12*20*3*6;
 vector<unsigned char> data(3*count);atomic<int> next{0};
 vector<thread> pool;
 for(int i=0;i<8;i++)pool.emplace_back([&]{
 for(int j;(j=next++)<count;){
 seed=j+71;V n{0,1,0},p{(j%144+.5f)/8-9,.005f,(j/144+.5f)/8-15};
 if(j>=floorCount){
 int k=j-floorCount,l=k/240;
 p=V{(k%12+.5f)*1.5f-9,.35f+l/6*1.6f,(k/12%20+.5f)*1.5f-15};
 n=0.f;n[l%6/2]=l%2?-1:1;
 }
 V c=0.f;for(int a=0;a<768;a++)c+=sampleRay(p,n);
 for(int k=0;k<3;k++)data[j*3+k]=min(255.f,c[k]*255/768);
 }});
 for(auto &t:pool)t.join();
 FILE *file=fopen("assets/gi.bin","wb");fwrite(data.data(),1,data.size(),file);fclose(file);
}
