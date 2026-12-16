(() => {
 const $=id=>document.getElementById(id), guide=$('daDemoGuide');
 $('daDemoGuideOpen').onclick=()=>guide.showModal();
 $('daDemoClose').onclick=$('daDemoOffice').onclick=()=>guide.close();
 $('daDemoAssignment').onclick=()=>{
  guide.close();
  document.dispatchEvent(new CustomEvent('avighna:open-coached-app',{detail:'dashboard'}));
  $('dashboardTitle').setAttribute('tabindex','-1');
  $('dashboardTitle').focus();
 };
})();
