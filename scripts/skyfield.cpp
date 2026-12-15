// Offline sky visibility for the two exterior irradiance volumes.
// Voxelize the static meshes and transport transmittance along a
// Fibonacci hemisphere. Each sweep only keeps the last two planes.
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <fstream>
#include <thread>
#include <vector>

using Vec = std::array<float, 3>;
using Index = std::array<int, 3>;
using Bytes = std::vector<uint8_t>;
using Plane = std::vector<float>;
struct Shape { float opacity; Vec p, u, v, w; };
static_assert(sizeof(Shape) == sizeof(float)*13);

inline Vec minus(Vec a,Vec b) {return {a[0]-b[0],a[1]-b[1],a[2]-b[2]};}
inline Vec times(Vec v,float a) {return {a*v[0],a*v[1],a*v[2]};}
inline float dot(Vec a,Vec b) {return a[0]*b[0]+a[1]*b[1]+a[2]*b[2];}
inline Vec abs3(Vec a) {return {std::abs(a[0]),std::abs(a[1]),std::abs(a[2])};}
inline Vec cross(Vec a,Vec b) {
  return {a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]};
}
inline int major(Vec a){
  return std::abs(a[0])>std::abs(a[1])?(std::abs(a[0])>std::abs(a[2])?0:2):(std::abs(a[1])>std::abs(a[2])?1:2);
}

struct Grid {
  const Index size, stride;
  const Vec start, step;
  const int volume;
  Bytes matter;

  Grid(Index n, Vec o, Vec delta) :size(n),stride{1,n[0],n[0]*n[1]},start(o),step(delta),volume(n[0]*n[1]*n[2]),matter(volume) {}
  inline int index(Index p)const{return p[0]+p[1]*stride[1]+p[2]*stride[2];}
  inline Vec world(Index p)const{
    Vec q;
    for(int j=0;j<3;j++)q[j]=start[j]+(p[j]+.5f)*step[j];
    return q;
  }
  inline void set(Index p,float strength){
    auto &cell=matter[index(p)];
    // Never count the same face twice when solids and facade meshes meet.
    cell=std::max(cell,static_cast<uint8_t>(std::round(255*std::min(1.f,strength))));
  }
  void prism(const Shape &shape){
    const auto &c=shape.p;
    Index first,last;
    Vec half{},edge{},normal[3]={shape.u,shape.v,shape.w};
    for(int i=0;i<3;i++){
      float extent=(std::abs(shape.u[i])+std::abs(shape.v[i])+std::abs(shape.w[i]))*.5f;
      first[i]=std::max(0,int(std::floor((c[i]-extent-start[i])/step[i])));
      last[i]=std::min(size[i]-1,int(std::floor((c[i]+extent-start[i])/step[i])));
      if(last[i]<first[i])return;
      float d=std::sqrt(dot(normal[i],normal[i]));
      if(d<.00001f)return;
      normal[i]=times(normal[i],1/d);
      half[i]=.5f*d;
      edge[i]=.5f*dot(abs3(normal[i]),step);
    }
    Vec thickness=half;
    std::sort(thickness.begin(),thickness.end());
    const float weight=shape.opacity*std::min(1.f,thickness[1]*2.3f/step[0]);
    for(int z=first[2];z<=last[2];z++)for(int y=first[1];y<=last[1];y++)
      for(int x=first[0];x<=last[0];x++){
        const Index p{x,y,z};
        auto delta=minus(world(p),c);
        float cover=1;
        for(int j=0;j<3;j++){
          float distance=std::abs(dot(normal[j],delta));
          float reach=std::max(half[j],edge[j]*.57f);
          cover=std::min(cover,(reach+edge[j]-distance)/(edge[j]*1.34f));
        }
        if(cover>0)set(p,weight*cover);
      }
  }
  void triangle(const Shape &t){
    // Project onto the major plane; the three interpolated positions are
    // in world space, so rotated elevation meshes need no special cases.
    const Vec a=t.p,b=t.u,c=t.v,ab=minus(b,a),ac=minus(c,a);
    const int k=major(cross(ab,ac)),u=(k+1)%3,v=(k+2)%3;
    const float det=ab[u]*ac[v]-ab[v]*ac[u];
    if(std::abs(det)<.0001f)return;
    auto lower=[&](int d){return std::max(0,int(std::floor((std::min({a[d],b[d],c[d]})-start[d])/step[d])));};
    auto upper=[&](int d){return std::min(size[d]-1,int(std::floor((std::max({a[d],b[d],c[d]})-start[d])/step[d])));};
    const auto x1=upper(u),y1=upper(v);
    for(int j=lower(v);j<=y1;j++)for(int i=lower(u);i<=x1;i++){
      float x=start[u]+(i+.5f)*step[u]-a[u],y=start[v]+(j+.5f)*step[v]-a[v];
      float r=(x*ac[v]-y*ac[u])/det,s=(y*ab[u]-x*ab[v])/det;
      if(r<-.0004f||s<-.0004f||r+s>1.0004f)continue;
      Index p;
      p[u]=i;p[v]=j;
      p[k]=int(std::floor((a[k]+ab[k]*r+ac[k]*s-start[k])/step[k]));
      if(p[k]>=0&&p[k]<size[k])set(p,1);
    }
  }

  // Rearrange the field once per sweep axis, making the propagation loop
  // contiguous even when rays approach from the east or west.
  void sweep(int axis,const std::vector<Vec> &dirs,Plane &result)const{
    const int u=axis==0?1:0,v=axis==2?1:2;
    const int w=size[u],h=size[v],d=size[axis],pitch=w*h;
    const int workers=std::min(6,int(dirs.size()));
    if(!workers)return;
    Bytes blockers(volume);
    auto each=[&](auto fn){
      for(int k=0;k<d;k++)for(int j=0;j<h;j++){
        int base=k*stride[axis]+j*stride[v];
        for(int i=0;i<w;i++)fn(base+i*stride[u],i+w*j+pitch*k);
      }
    };
    each([&](int i,int j){blockers[j]=matter[i];});
    std::vector<Plane> accum(workers,Plane(volume));
    std::vector<std::thread> threads;
    for(int thread=0;thread<workers;thread++)threads.emplace_back([&,thread](){
      Plane a(pitch),b(pitch);
      auto &sum=accum[thread];
      for(int r=thread;r<int(dirs.size());r+=workers){
        const auto &dir=dirs[r];
        const int sign=dir[axis]>0?1:-1;
        const float length=step[axis]/std::abs(dir[axis]);
        const float du=dir[u]*length/step[u],dv=dir[v]*length/step[v];
        const float weight=.61f+.78f*dir[1];
        // Some of the blocked energy returns as diffuse bounce light.
        // Distant obstructions therefore have less effect than local ones.
        const float extinction=std::exp(-length/28.5f);
        std::fill(a.begin(),a.end(),0.f);
        int prevU=0,prevV=0;
        for(int n=0;n<d;n++){
          const int k=sign>0?d-1-n:n;
          const int x=int(std::floor((n+1)*du+.5f)),y=int(std::floor((n+1)*dv+.5f));
          const int dx=x-prevU,dy=y-prevV;
          prevU=x;prevV=y;
          for(int j=0;j<h;j++){
            const int low=std::max(-dx,0),high=std::min(w,w-dx);
            const int offset=j*w,base=offset+k*pitch,source=offset+dy*w+dx;
            if(j+dy<0||j+dy>=h){
              for(int i=0;i<w;i++)b[offset+i]=blockers[base+i]/255.f;
              continue;
            }
            if(low)b[offset]=blockers[base]/255.f;
            if(high<w)b[offset+w-1]=blockers[base+w-1]/255.f;
            for(int i=low;i<high;i++){
              const float value=a[source+i]*extinction,solid=blockers[base+i]/255.f;
              sum[base+i]+=weight*value;
              b[offset+i]=value+(1-value)*solid;
            }
          }
          std::swap(a,b);
        }
      }
    });
    for(auto &thread:threads)thread.join();
    each([&](int i,int j){
      for(auto &sum:accum)result[i]+=sum[j];
    });
  }
  Bytes bake(int count)const{
    std::array<std::vector<Vec>,3> groups;
    for(int i=0;i<count;i++){
      const double y=(i+.5)/count,angle=i*2.39996322973,r=std::sqrt(1-y*y);
      Vec dir{float(r*std::sin(angle)),float(y),float(r*std::cos(angle))},stepDir;
      for(int j=0;j<3;j++)stepDir[j]=dir[j]/step[j];
      groups[major(stepDir)].push_back(dir);
    }
    Plane sum(volume);
    for(int k=0;k<3;k++)sweep(k,groups[k],sum);
    // Filter the angular samples before quantization. Trilinear filtering
    // during play fills in between adjacent probe centres.
    for(int k=0;k<3;k++){
      Plane smooth(sum);
      const int off=stride[k];
      for(int i=0;i<volume;i++){
        const int t=(i/off)%size[k];
        if(t>0&&t<size[k]-1)smooth[i]=sum[i]*.684f+(sum[i-off]+sum[i+off])*.158f;
      }
      sum.swap(smooth);
    }
    Bytes out(volume);
    for(int i=0;i<volume;i++){
      const float val=std::clamp(sum[i]/count,0.f,1.f);
      out[i]=uint8_t(std::round(val*42.f)*6);
    }
    return out;
  }
};
int main(int argc,char **argv){
  if(argc!=13)return 2;
  Index size;
  Vec lower,step;
  for(int i=0;i<3;i++){
    size[i]=std::atoi(argv[3+i]);lower[i]=std::atof(argv[6+i]);step[i]=std::atof(argv[9+i]);
    if(size[i]<2||size[i]>2048||step[i]<=0)return 3;
  }
  Grid grid(size,lower,step);
  std::ifstream in(argv[1],std::ios::binary);
  if(!in)return 4;
  Shape shape;
  while(in.read(reinterpret_cast<char*>(&shape),sizeof(shape))){
    if(shape.opacity<0)grid.triangle(shape);
    else grid.prism(shape);
  }
  const auto result=grid.bake(std::atoi(argv[12]));
  std::ofstream out(argv[2],std::ios::binary);
  out.write(reinterpret_cast<const char*>(result.data()),result.size());
  return out?0:5;
}
