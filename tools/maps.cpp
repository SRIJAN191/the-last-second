// Original offline textures. Run tools/maps.sh to regenerate.
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <vector>
using namespace std;
double smooth(double a){return a*a*(3-2*a);}
double blend(double a,double b,double t){return a+(b-a)*t;}
double hash2(int x,int y){
 unsigned h=x*32547117u+y*398716403u; h=(h^(h>>16))*0x7feb352du; h=(h^(h>>15))*0x846ca68bu;
 return (h^(h>>16))/2147483648.-1.;
}
double n(double x,double y,int s=0){
 int i=floor(x),j=floor(y); double a=smooth(x-i), b=smooth(y-j);
 if(s){i=(i%s+s)%s;j=(j%s+s)%s;}
 int k=s?(i+1)%s:i+1,l=s?(j+1)%s:j+1;
 return blend(blend(hash2(i,j),hash2(k,j),a),blend(hash2(i,l),hash2(k,l),a),b);
}
double fb(double x,double y,int f=1,double p=.52,int layers=8,bool ridge=false){
 double r=0,a=1;
 for(int i=0;i<layers;i++,a*=p,f*=2){
 double t=n(x*f,y*f,f); r+=a*(ridge?(.38-abs(t)):t);}
 return r;
}
struct V{
 double x,y,z;
 V operator*(double w)const{return {x*w,y*w,z*w};}
 V operator+(V v) const{return {x+v.x,y+v.y,z+v.z};}
};
V mix(V a,V b,double t){return a*(1-t)+b*t;}
double sat(double t){return clamp(t,0.,1.);}
void write(const char* name,int w,int h,const vector<V>& a){
 FILE* f=fopen(name,"wb");fprintf(f,"P6\n%d %d\n255\n",w,h);
 for(V v:a)for(double c:{v.x,v.y,v.z})fputc(clamp(int(c),0,255),f);fclose(f);
}
int main(){
 int N=1024;
 vector<V> rock(N*N),wood(N*N);
 for(int i=0;i<N*N;i++){
 double u=(i%N)*1./N,v=(i/N)*1./N;
 double a=fb(u,v,4,.63),b=fb(u+.02*a,v+.02*a,8,.7,7,true),t=fb(u,v,32,.74,5);
 double stone=163+24*a+32*b+t*16+hash2(i,12)*16-55*sat(6*(-t-1.05));
 rock[i]={stone+6*a,stone+3*a,stone-5*a};
 double y=v+.008*fb(u,v,4,.49)+.012*fb(u,v,2,.5);
 double grain=sin(245*3.14159265*2*y+fb(u,y*16,4)*2);
 double st=137+grain*17+fb(u,y*32,4,.65,4)*29+a*15+t*9-34*sat(3*n(u*5,y*415,5));
 wood[i]={st*1.08,st,st*.9};
 }
 write("stone.ppm",N,N,rock);write("grain.ppm",N,N,wood);
 const int W=4096,H=1720;
 vector<V> m(W*H);
 for(int i=0;i<W*H;i++){
 double x=(i%W)/double(W),y=(i/W)/double(H);
 double cloud=fb(x,y*.44,5,.59,8,true);
 m[i]=mix({87,145,179},{255,250,227},sat(y*1.9+.11+cloud*.24));
 }
 // Scan each ridge front to back, preserving the highest projection in each column.
 for(int k=0;k<4;k++){
 vector<int> top(W,H-1);
 auto height=[&](double x,double z){
 double p=x/4096.+k*.817,q=z/4096.+k*.057;
 double drift=fb(p,q,9,.48,5);
 double detail=fb(p+.013*drift,q,16,.52,8,true);
 double peak=0;
 for(double apex:{.088,.239,.353,.475,.61,.73,.83,.94}){
 double cx=apex+.046*sin(k*5+apex*25);
 peak=max(peak,(1.-abs(x/4096.-cx)*8)*(.76+.22*sin(apex*31+2*k)));
 }
 return 540+(k==0?440:k==1?280:k==2?90:-200)+peak*(k<2?370:170)+drift*78+detail*205-abs(z-80-75*drift)*.88;
 };
 vector<double> prev(W);
 for(int z=680;z>=-270;z--){
 double last=height(-1,z);
 for(int x=0;x<W;x++){
 double a=height(x,z),dx=a-last,dz=prev[x]-a;last=a;prev[x]=a;
 int y=clamp(H-int(a),0,H-1);
 if(y>=top[x])continue;
 double len=sqrt(1+dx*dx+dz*dz),lit=sat((.84*dx+.52-.15*dz)/len);
 double cover=sat(2.2*(1/len-.35)+(a-915)*.0036+hash2(x,z)*.1);
 V dark={32,55,76},snow={179,208,226};
 V color=mix(dark+V{110,101,89}*lit,snow+V{141,100,64}*lit,cover);
 double fog=sat(.23-.075*k+.48*sat(1.8-a/576)+.08*n(x*.007,z*.002));
 color=mix(color,{207,227,231},fog);
 for(int j=y;j<top[x];j++)m[j*W+x]=color;
 top[x]=y;
 }}
 }
 write("peaks.ppm",W,H,m);
}
