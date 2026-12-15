// Render the sky once from a volume of water vapour, recording opacity,
// skylight and direct transmission from four directions in two panoramas.
// The running game can then change the light and reflect the same sky on
// the pond and window glass at the cost of two texture lookups.
#include <cmath>
#include <algorithm>
#include <array>
#include <thread>
#include <vector>
#include <fstream>
#include <cstdio>
using namespace std;
using byte_t=unsigned char;
constexpr float pi=3.14159265359f;
// Lengths in km. The square horizontal section tiles in both directions.
constexpr int N=512,H=72;
constexpr float side=12.f,low=1.14f,high=2.814f,dy=(high-low)/(H-1);
int seed=35703;

template<typename F> void parallel(int n,F f){
  vector<thread> pool;
  for(int p=0;p<8;p++)pool.emplace_back([=](){for(int i=p;i<n;i+=8)f(i);});
  for(auto& th:pool)th.join();
}
float sat(float x){return min(1.f,max(0.f,x));}
float mix(float a,float b,float k){return a+(b-a)*k;}
float smooth(float x){x=sat(x);return x*x*(3.f-2.f*x);}
uint32_t hash1(uint32_t v){
  v=(v^(v>>16))*0x7feb352du;v=(v^(v>>15))*0x846ca68bu;return v^(v>>16);
}
float random1(uint32_t v){return float(hash1(v)&0xffffu)/65535.f;}
float noise(float x,float y,float z,int repeats,uint32_t s){
  x*=repeats;y*=repeats;z*=repeats;
  int ix=floorf(x),iy=floorf(y),iz=floorf(z);
  float u=smooth(x-ix),v=smooth(y-iy),w=smooth(z-iz);
  auto at=[&](int i,int j,int k){
    return random1((((ix+i+repeats*8)%repeats)*0x76857ef1u)^
      (((iz+k+repeats*8)%repeats)*0x28a65ed1u)^((iy+j)*0x74321af5u)^s^uint32_t(seed));
  };
  auto row=[&](int j,int k){return mix(at(0,j,k),at(1,j,k),u);};
  return mix(mix(row(0,0),row(1,0),v),mix(row(0,1),row(1,1),v),w);
}
// Inverted cell distance rounds out the edges of billows.
float cell(float x,float y,float z,int count,uint32_t s){
  x*=count; y*=count; z*=count;
  int ix=floorf(x),iy=floorf(y),iz=floorf(z);
  float best=1.16f;
  for(int i=ix-1;i<=ix+1;i++)for(int j=iy-1;j<=iy+1;j++)for(int k=iz-1;k<=iz+1;k++){
    uint32_t key=((i+count*3)%count)*53424327u^j*62910943u^((k+count*3)%count)*91349143u^s^seed;
    float dx=x-i-.07f-.86f*random1(key),dy=y-j-.07f-.86f*random1(key+345),dz=z-k-.07f-.86f*random1(key+725);
    best=min(best,dx*dx+dy*dy+dz*dz);
  }
  return 1.f-sqrtf(best);
}
struct Voxel {byte_t density,ambient,light[4];};
vector<Voxel> field(N*N*H);
Voxel& at(int i,int j,int k){return field[(j*N+(k&(N-1)))*N+(i&(N-1))];}
byte_t pack(float v){return byte_t(255.f*sat(v)+.5f);}
float base=.588f;
void water(int k){
  for(int i=0;i<N;i++){
    float x=i/float(N),z=k/float(N);
    float land=.51f*noise(x,0,z,4,19)+.32f*noise(x,0,z,8,12)+.17f*noise(x,0,z,18,14);
    float band=noise(x,0,z,5,336);
    float floor=.018f+.083f*noise(x,0,z,5,189)+.025f*noise(x,0,z,13,2367);
    float tower=.54f+.45f*band;
    for(int j=0;j<H;j++){
      float h=j/float(H-1),y=j*dy/side;
      float fall=max(0.f,(floor+.114f-h)*2.375f)+.39f*powf(h/tower,1.78f);
      float u=x-.012f*h,v=z+.01f*h;
      float f=.34f*land+.28f*noise(u,y*.87f,v,9,82364)+.183f*noise(u,y,v,17,23)+.112f*noise(u,y,v,29,79);
      // No need for high-frequency erosion in empty space.
      if(f+.22f<base+fall)continue;
      float warp=noise(u,y,v,37,21)-.5f;
      float w=u+warp*.0111f,t=v+warp*.0106f;
      f+=.158f*cell(w,y,t,15,85)+.087f*cell(w,y,t,34,886);
      if(f+.091f<base+fall)continue;
      f+=.048f*cell(w,y,t,69,128)+.041f*noise(u,y,v,122,1456);
      float q=smooth((f-base-fall)*8.419f)*smooth(h*19.f)*smooth((.983f-h)*9.f);
      at(i,j,k).density=pack(q);
    }
  }
}
// Sweep the light volume top down. Use a narrow exponential lobe for
// single scattering and a broader one for the light diffusing through
// the interior. The brightest highlights come from thin sunlit edges.
void lighting(int id){
  const float dirs[][3]={{0,1,0},{.93f,.52f,-.24f},{.32f,.91f,.52f},{-.87f,.47f,.35f},{-.98f,.166f,.15f}};
  float dx=dirs[id][0]/dirs[id][1],dz=dirs[id][2]/dirs[id][1];
  float path=dy*sqrtf(1.f+dx*dx+dz*dz);
  dx*=dy*N/side;dz*=dy*N/side;
  int ox=floorf(dx),oz=floorf(dz);dx-=ox;dz-=oz;
  vector<float> prev(N*N),now(N*N);
  for(int j=H-1;j>=0;j--){
    auto read=[&](int x,int z){return prev[((z+oz)&(N-1))*N+((x+ox)&(N-1))];};
    for(int k=0;k<N;k++)for(int i=0;i<N;i++){
      auto& v=at(i,j,k);
      float depth=mix(mix(read(i,k),read(i+1,k),dx),mix(read(i,k+1),read(i+1,k+1),dx),dz);
      float increment=v.density*(33.f/255.f)*path;
      now[k*N+i]=depth+increment;
      if(!v.density)continue;
      float thick=depth+.323f*increment;
      if(id==0)v.ambient=pack(.26f+.38f*(float(j)/H)+.432f*expf(-thick*.15f));
      else v.light[id-1]=pack(.612f*expf(-thick*.77f)+.388f*expf(-thick*.097f));
    }
    swap(prev,now);
  }
}
struct Sample{
  float d,a,l[4];
  void accumulate(const Voxel& v,float f){
    f*=v.density/255.f;
    d+=f;a+=v.ambient*f;
    for(int i=0;i<4;i++)l[i]+=v.light[i]*f;
  }
};
Sample sampleField(float x,float y,float z){
  int i=floorf(x),j=min(H-2,max(0,int(y))),k=floorf(z);
  x-=i;y-=j;z-=k;
  Sample q{};
  for(int v=0;v<2;v++)for(int w=0;w<2;w++){
    float f=(v?y:1-y)*(w?z:1-z);
    q.accumulate(at(i,j+v,k+w),f*(1-x));
    q.accumulate(at(i+1,j+v,k+w),f*x);
  }
  return q;
}
int W=3584;
vector<byte_t> uv,sun;
// Resolve the small curls at an edge on a separate scale from the
// lighting grid. This avoids storing a second 12-km volume at 5 m.
constexpr int M=128;
vector<float> detail(M*M*M);
float& grain(int i,int j,int k){
  return detail[(((j&(M-1))*M+(k&(M-1)))*M+(i&(M-1)))];
}
void turbulence(int j){
  for(int i=0;i<M;i++)for(int k=0;k<M;k++){
    float u=i/float(M),v=j/float(M),w=k/float(M);
    grain(i,j,k)=.46f*noise(u,v,w,9,223)+.28f*noise(u,v,w,17,523)+.166f*noise(u,v,w,37,317)+.094f*noise(u,v,w,66,981)-.5f;
  }
}
float eddies(float u,float v,float w){
  int i=floorf(u),j=floorf(v),k=floorf(w);
  u-=i;v-=j;w-=k;
  auto row=[&](int y,int z){return mix(grain(i,y,z),grain(i+1,y,z),u);};
  return mix(mix(row(j,k),row(j+1,k),v),mix(row(j,k+1),row(j+1,k+1),v),w);
}
void render(int j){
  float altitude=(.5f-(j+.5f)*2/W)*pi;
  float y=sinf(altitude),c=cosf(altitude);
  if(y<.037f)return;
  for(int i=0;i<W;i++){
    float az=((i+.5f)/W-.5f)*pi*2;
    float dx=cosf(az)*c*N/side,dz=sinf(az)*c*N/side;
    float start=low/y,end=min(24.f,high/y);
    float step=.00851f+start*.00081f;
    float offset=.286f+.428f*random1(i*46889+j*11777);
    float tau=1,ambient=0,lights[4]={};
    for(float t=start+offset*step;t<end&&tau>.003f;t+=step){
      float level=(t*y-low)/dy;
      float x=t*dx,z=t*dz;
      auto q=sampleField(x,level,z);
      if(q.d<.001f)continue;
      float e=eddies(x*2.48f,level*2.45f,z*2.48f)+.56f*eddies(z*6.22f,level*6.13f,x*6.22f);
      float mass=sat(q.d-.052f+e*.548f);
      float a=(1-expf(-mass*step*34.8f))*tau;
      tau-=a;
      float light=a/q.d/255.f;
      ambient+=q.a*light;
      for(int k=0;k<4;k++)lights[k]+=q.l[k]*light;
    }
    float opacity=1.f-tau;
    float haze=smooth((y-.04f)*8.1f);
    int p=(j*W+i)*3;
    uv[p]=pack(ambient*haze);uv[p+1]=pack(opacity*haze);uv[p+2]=pack(lights[1]*haze);
    sun[p]=pack(lights[0]*haze);sun[p+1]=pack(lights[2]*haze);sun[p+2]=pack(lights[3]*haze);
  }
}
void write(const char* path,vector<byte_t>& bytes){
  ofstream dst(path,ios::binary);dst<<"P6\n"<<W<<" "<<W/4<<"\n255\n";
  dst.write(reinterpret_cast<const char*>(bytes.data()),bytes.size());
}
int main(int argc,char** argv){
  if(argc>1)W=atoi(argv[1]);
  if(argc>2)seed=atoi(argv[2]);
  if(argc>3)base=atof(argv[3]);
  uv.resize(W*W/4*3);sun.resize(uv.size());
  parallel(N,water);parallel(5,lighting);parallel(M,turbulence);parallel(W/4,render);
  write("ref/sky-ambient.ppm",uv);write("ref/sky-sun.ppm",sun);
  for(int j=0;j<W/4;j+=W/32){
    float coverage=0;
    for(int i=0;i<W;i++)coverage+=uv[3*((j+W/64)*W+i)+1]/255.f;
    printf("%3.0f degrees, %2.1f percent cover\n",90.f-(j+W/64)*360.f/W,100*coverage/W);
  }
}
