/* Menu item details page: reads ?id= from the link and loads GET /menu_items/:id */
(async () => {
  const $ = (id) => document.getElementById(id), id = new URLSearchParams(location.search).get('id');
  try {
    if (!id) throw new Error('No dish selected. Please choose a dish from the menu.');
    const i = await API.get('/menu_items/' + id);
    document.title = i.name + ' | LAVO Restaurant';
    $('item-name').textContent = i.name;
    $('item-price').textContent = '$' + i.price;
    $('item-crumb').textContent = i.section + ' / ' + i.name;
    $('item-eyebrow').textContent = i.section.toUpperCase();
    $('item-img').src = i.image_url || 'images/placeholder.svg';
    $('item-img').alt = i.name;
    $('item-av').outerHTML = UI.badge(i.available ? 'Available' : 'Sold out').replace('<span', '<span id="item-av"');
    $('item-reserve').href = 'reserve.html?item=' + i.id; // opens the form with this dish already selected
  } catch (err) {
    $('item-name').textContent = 'Dish not found';
    UI.msg($('item-msg'), UI.esc(err.message), 'err');
  }
})();
