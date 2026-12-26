// يبني الفهرس: لكل كلمة، قايمة الصفحات وعدد مرات ظهورها
#define _GNU_SOURCE
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
#include <sys/mman.h>
#include <sys/stat.h>
#include <fcntl.h>
#include <time.h>
#define H (1u<<25)
typedef struct{uint32_t off;uint32_t doc,tf;uint32_t n,cap;uint32_t*p;uint8_t len;}W; static uint32_t*tab;static W*w;static uint32_t nw;static char*pool;static size_t np;
static double now(){struct timespec t;clock_gettime(CLOCK_MONOTONIC,&t);return t.tv_sec+t.tv_nsec*1e-9;}
int main(){int fd=open("wiki/all.txt",O_RDONLY);struct stat s;fstat(fd,&s);unsigned char*d=mmap(0,s.st_size,PROT_READ,MAP_PRIVATE|MAP_POPULATE,fd,0);tab=calloc(H,4);w=malloc(sizeof(W)*12000000);pool=malloc(400000000);
 uint32_t doc=0,dl=0;FILE*L=fopen("wiki/len.bin","wb");unsigned char b[256];int n=0;
 for(size_t i=0;i<=(size_t)s.st_size;){int c=i<(size_t)s.st_size?d[i]:1;int let=0,o1=0,o2=0,adv=1;
  if(c>=0xD8&&c<=0xDB){adv=2;int u=((c&31)<<6)|(d[i+1]&63);if(u==0x640||(u>=0x64B&&u<=0x65F)||u==0x670){i+=2;continue;}if((u>=0x621&&u<=0x64A)||(u>=0x671&&u<=0x6D3)){let=1;if(u==0x622||u==0x623||u==0x625)u=0x627;o1=0xC0|(u>>6);o2=0x80|(u&63);}}
  if(let){if(n<250){b[n++]=o1;b[n++]=o2;}i+=2;continue;}
  if(n){uint32_t h=2166136261u;for(int k=0;k<n;k++)h=(h^b[k])*16777619u;h&=H-1;uint32_t id;while((id=tab[h])&&(w[id-1].len!=n||memcmp(pool+w[id-1].off,b,n)))h=(h+1)&(H-1);if(!id){if(nw>=11999990)exit(3);W*x=&w[nw++];memset(x,0,sizeof*x);x->off=np;x->len=n;memcpy(pool+np,b,n);np+=n;x->doc=~0u;tab[h]=id=nw;}W*x=&w[id-1];if(x->doc!=doc){if(x->n+2>x->cap){x->cap=x->cap?x->cap*2:4;x->p=realloc(x->p,x->cap*4);}x->p[x->n]=doc;x->p[x->n+1]=0;x->n+=2;x->doc=doc;}x->p[x->n-1]++;dl++;n=0;}
  if(c==1){fwrite(&dl,4,1,L);dl=0;doc++;if(i>=(size_t)s.st_size)break;}i+=adv>1&&!let?1:adv;}
 fclose(L);FILE*V=fopen("wiki/vocab.bin","wb"),*P=fopen("wiki/post.bin","wb");uint64_t o=0;for(uint32_t i=0;i<nw;i++){fwrite(&w[i].len,1,1,V);fwrite(pool+w[i].off,1,w[i].len,V);fwrite(&o,8,1,V);uint32_t m=w[i].n;fwrite(&m,4,1,V);fwrite(w[i].p,4,m,P);o+=m;}fclose(V);fclose(P);printf("docs %u words %u postings %lu\n",doc,nw,o/2);}
