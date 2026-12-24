/* Shared property facts: one source for the public UI and structured data. */
(function () {
  'use strict';
  const labels = {
    ru: {heading:'Характеристики квартиры',capacity:'Максимум гостей',separate_beds:'Отдельных спальных мест',bedrooms:'Спальни',bathrooms:'Санузлы',corporate_min_days:'Минимальный срок для компаний, дней',air_conditioning:'Кондиционер',wifi:'Wi-Fi',kitchen:'Кухня',washing_machine:'Стиральная машина',private_entrance:'Отдельный вход',yard:'Двор',parking:'Парковка',barbecue:'Мангал'},
    en: {heading:'Apartment features',capacity:'Maximum guests',separate_beds:'Separate sleeping places',bedrooms:'Bedrooms',bathrooms:'Bathrooms',corporate_min_days:'Minimum corporate stay, days',air_conditioning:'Air conditioning',wifi:'Wi-Fi',kitchen:'Kitchen',washing_machine:'Washing machine',private_entrance:'Private entrance',yard:'Yard',parking:'Parking',barbecue:'Barbecue'},
    he: {heading:'מאפייני הדירה',capacity:'מספר אורחים מרבי',separate_beds:'מקומות שינה נפרדים',bedrooms:'חדרי שינה',bathrooms:'חדרי רחצה',corporate_min_days:'מינימום ימי שהייה לחברות',air_conditioning:'מיזוג אוויר',wifi:'Wi-Fi',kitchen:'מטבח',washing_machine:'מכונת כביסה',private_entrance:'כניסה נפרדת',yard:'חצר',parking:'חניה',barbecue:'מנגל'}
  };
  const numericKeys=['capacity','separate_beds','bedrooms','bathrooms','corporate_min_days'];
  const amenityKeys=['air_conditioning','wifi','kitchen','washing_machine','private_entrance','yard','parking','barbecue'];
  const known = (p,key) => p.amenities && typeof p.amenities[key]==='boolean';
  function facts(p,lang,corporate) {
    const l=labels[lang]||labels.he, rows=[], schema={}, extra=[], amenities=[];
    for(const key of numericKeys){
      if(key==='corporate_min_days'&&!corporate)continue;
      if(p[key]===null||p[key]===undefined||p[key]==='')continue;
      const value=Number(p[key]);
      if(!Number.isFinite(value)||value<((key==='bedrooms'||key==='bathrooms')?0:1)||!Number.isInteger(value))continue;
      rows.push({key,label:l[key],value});
      if(key==='capacity')schema.occupancy={'@type':'QuantitativeValue',maxValue:value};
      else if(key==='bedrooms')schema.numberOfBedrooms=value;
      else if(key==='bathrooms')schema.numberOfBathroomsTotal=value;
      else extra.push({'@type':'PropertyValue',name:l[key],value});
    }
    for(const key of amenityKeys){
      if(!known(p,key)||!p.amenities[key])continue;
      rows.push({key,label:l[key],value:null});
      amenities.push({'@type':'LocationFeatureSpecification',name:l[key],value:true});
    }
    if(extra.length)schema.additionalProperty=extra;
    if(amenities.length)schema.amenityFeature=amenities;
    return {rows,schema,heading:l.heading};
  }
  function render(p,lang,corporate){
    const {rows,schema,heading}=facts(p,lang,corporate);
    if(!rows.length)return null;
    const section=document.createElement('section');section.className='property-features';
    section.dataset.featureSchema=JSON.stringify(schema);
    const title=document.createElement('h2');title.textContent=heading;section.append(title);
    const list=document.createElement('ul');list.className='property-feature-list';
    for(const fact of rows){
      const item=document.createElement('li');item.dataset.featureKey=fact.key;
      const label=document.createElement('span');label.textContent=fact.label;item.append(label);
      if (fact.value !== null) {
        const value = document.createElement('strong');
        value.textContent = String(fact.value);
        item.append(value);
      } else {
        item.classList.add('property-feature-amenity');
        const check = document.createElement('span');
        check.className = 'property-feature-check';
        check.setAttribute('aria-hidden', 'true');
        check.textContent = '✓';
        item.append(check);
      }
      list.append(item);
    }
    section.append(list);return section;
  }
  function legacyAmenities(p,lang){
    const l=labels[lang]||labels.he;
    const hasData=amenityKeys.some(key=>known(p,key));
    return ['wifi','kitchen','washing_machine'].filter(key=>!hasData||(known(p,key)&&p.amenities[key])).map(key=>l[key]);
  }
  window.BLAGO_FEATURES=Object.freeze({facts,render,legacyAmenities,hasAmenityData:p=>amenityKeys.some(key=>known(p,key))});
})();
