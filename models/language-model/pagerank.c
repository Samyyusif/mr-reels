// ترتيب الصفحات بالروابط (PageRank) على روابط ويكيبيديا العربية الحقيقية
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
#define H (1u<<25)
typedef struct{char*t;uint32_t id;}E;static E*tb;static char*pool;static size_t np;
static uint32_t h32(const char*s){uint32_t h=2166136261u;while(*s)h=(h^(unsigned char)*s++)*16777619u;return h&(H-1);}
static E*get(const char*s,int add){uint32_t h=h32(s);while(tb[h].t&&strcmp(tb[h].t,s))h=(h+1)&(H-1);if(!tb[h].t){if(!add)return 0;tb[h].t=strcpy(pool+np,s);np+=strlen(s)+1;}return &tb[h];}
static FILE*f;static char B[1<<20];static size_t bl,bp;static int gc(){if(bp==bl){bl=fread(B,1,sizeof B,f);bp=0;if(!bl)return -1;}return (unsigned char)B[bp++];}
static char fld[32][1024];static int st;
static int row(){int c;if(!st){ // دور على VALUES
  static const char*k="VALUES";int m=0;while((c=gc())!=-1){if(c==k[m]){if(!k[++m]){st=1;break;}}else m=c==k[0];}if(!st)return 0;}
 while((c=gc())!='('){if(c==-1)return 0;if(c==';'){st=0;return row();}}
 int n=0,l=0,q=0;for(;;){c=gc();if(q){if(c=='\\'){c=gc();if(l<1023)fld[n][l++]=c;}else if(c=='\'')q=0;else if(l<1023)fld[n][l++]=c;}else if(c=='\'')q=1;else if(c==','||c==')'){fld[n][l]=0;l=0;if(n<31)n++;if(c==')')return n;}else if(l<1023)fld[n][l++]=c;}}
static void op(const char*p){char c[200];sprintf(c,"zcat dumps/%s.sql.gz",p);f=popen(c,"r");bl=bp=0;st=0;}
int main(){tb=calloc(H,sizeof(E));pool=malloc(800000000);uint32_t MX=20000000;uint32_t*red=calloc(MX,4);uint8_t*art=calloc(MX,1);
 op("page");while(row())if(!strcmp(fld[1],"0")){uint32_t id=atoi(fld[0]);E*e=get(fld[2],1);e->id=id;if(id<MX)art[id]=1;}pclose(f);
 op("redirect");while(row())if(!strcmp(fld[1],"0")){uint32_t id=atoi(fld[0]);E*e=get(fld[2],0);if(e&&id<MX){red[id]=e->id;}}pclose(f);
 uint32_t LM=0;uint32_t*lt=calloc(120000000,4);op("linktarget");while(row())if(!strcmp(fld[1],"0")){uint32_t id=atoi(fld[0]);E*e=get(fld[2],0);if(e&&id<120000000){uint32_t p=e->id;if(p<MX&&red[p])p=red[p];lt[id]=p;}if(id>LM)LM=id;}pclose(f);fprintf(stderr,"max lt %u\n",LM);free(pool);free(tb);
 size_t n=0,cap=200000000;uint32_t*a=malloc(cap*4),*b=malloc(cap*4);op("pagelinks");while(row())if(!strcmp(fld[1],"0")){uint32_t s=atoi(fld[0]),t=atoi(fld[2]);if(t<120000000&&lt[t]&&s<MX&&art[s]&&!red[s]&&lt[t]!=s&&n<cap){a[n]=s;b[n++]=lt[t];}}pclose(f);
 uint32_t*od=calloc(MX,4),*id=calloc(MX,4);for(size_t i=0;i<n;i++){od[a[i]]++;id[b[i]]++;}double N=0;for(uint32_t i=0;i<MX;i++)if(art[i]&&!red[i])N++;fprintf(stderr,"links %zu pages %.0f\n",n,N);
 double*r=calloc(MX,8),*q=calloc(MX,8);for(uint32_t i=0;i<MX;i++)if(art[i]&&!red[i])r[i]=1/N;
 for(int it=0;it<40;it++){double dg=0;memset(q,0,MX*8ul);for(uint32_t i=0;i<MX;i++)if(r[i]&&!od[i])dg+=r[i];for(size_t i=0;i<n;i++)q[b[i]]+=r[a[i]]/od[a[i]];for(uint32_t i=0;i<MX;i++)if(art[i]&&!red[i])q[i]=.15/N+.85*(q[i]+dg/N);else q[i]=0;double*t=r;r=q;q=t;}
 FILE*o=fopen("wiki/pr.bin","wb");for(uint32_t i=0;i<MX;i++)if(art[i]&&!red[i]){float v=r[i]*N;fwrite(&i,4,1,o);fwrite(&id[i],4,1,o);fwrite(&v,4,1,o);}fclose(o);}
