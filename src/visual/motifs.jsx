import React from 'react';
// 博物馆「先看」屏母题线图标：与固件 motifIcon 同语义（sun/island/wind/fish/leaf/trail），单色示意。
const M={
 sun:<><circle cx="120" cy="80" r="26" fill="none" stroke="currentColor" strokeWidth="5"/><path d="M120 40V26M120 134v-14M80 80H66M174 80h-14M92 52l-10-10M158 118l-10-10M148 52l10-10M82 118l10-10" stroke="currentColor" strokeWidth="5" strokeLinecap="round" fill="none"/></>,
 island:<><path d="M40 122h160M70 122c10-26 50-26 60 0" stroke="currentColor" strokeWidth="5" strokeLinecap="round" fill="none"/><path d="M120 96V62M120 62c-14-2-22-12-20-26 12 2 20 12 20 26 0-14 8-24 20-26 2 14-6 24-20 26" stroke="currentColor" strokeWidth="5" strokeLinecap="round" fill="none"/></>,
 wind:<><path d="M30 58h110c16 0 16-24 0-24M30 88h150c18 0 18 26 0 26M30 118h80" stroke="currentColor" strokeWidth="5" strokeLinecap="round" fill="none"/></>,
 fish:<><path d="M46 80c30-26 82-26 112 0-30 26-82 26-112 0Z" fill="none" stroke="currentColor" strokeWidth="5" strokeLinejoin="round"/><path d="M158 80l36-24v48Z" fill="none" stroke="currentColor" strokeWidth="5" strokeLinejoin="round"/><circle cx="76" cy="74" r="5" fill="currentColor"/></>,
 leaf:<><path d="M120 140C62 102 72 42 172 30c10 70-30 102-52 110Z" fill="none" stroke="currentColor" strokeWidth="5" strokeLinejoin="round"/><path d="M120 140c-8-50 12-80 42-100" stroke="currentColor" strokeWidth="5" strokeLinecap="round" fill="none"/></>,
 trail:<><path d="M40 132c42-10 30-42 72-52s40-30 78-42" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeDasharray="1 16" fill="none"/><path d="M176 32l16-6-4 16" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/></>
};
export function Motif({kind='leaf',className=''}){
 return <svg className={'motif '+className} viewBox="0 0 240 160" role="img" aria-label="母题示意" xmlns="http://www.w3.org/2000/svg">{M[kind]||M.leaf}</svg>;
}