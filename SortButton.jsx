import React from 'react';
const options={az:'Alfabetic A–Z',za:'Alfabetic Z–A',recent:'Ultimele adăugate',first:'Primele adăugate'};
export default function SortButton({value,onChange}){
  const letters=value==='az'?'AZ':value==='za'?'ZA':null;
  const up=value==='first';
  return <label className="sort-button" title={options[value]}>
    <svg viewBox="0 0 28 28" aria-hidden="true">
      {letters?<g fill="currentColor" stroke="none" textAnchor="middle" fontWeight="bold" fontSize="12">
        <text x="8" y="12">{letters[0]}</text><text x="8" y="25">{letters[1]}</text>
      </g>:<><circle cx="9" cy="14" r="7"/><path d="M9 10v4l3 2"/></>}
      <path d={up?'M22 24V4m-4 5 4-5 4 5':'M22 4v20m-4-5 4 5 4-5'}/>
    </svg>
    <select aria-label={'Sortează · '+options[value]} value={value} onChange={e=>onChange(e.target.value)}>
      {Object.entries(options).map(([v,label])=><option key={v} value={v}>{label}</option>)}
    </select>
  </label>
}
