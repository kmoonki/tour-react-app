const BASE_URL = 'https://apis.data.go.kr/B551011/KorService2/areaBasedList2';

/**
 * 선택한 지역 코드(areaCode)의 관광정보 목록을 조회합니다.
 * @param {string} areaCode - 한국관광공사 지역 코드 (예: '1', '39')
 * @returns {Promise<Array>} 이미지가 포함된 관광정보 배열
 */
export async function fetchTourByArea(areaCode) {
  const serviceKey = import.meta.env.VITE_TOUR_API_KEY;

  if (!serviceKey) {
    throw new Error('공공데이터포털 API 키가 설정되지 않았습니다.');
  }

  // Encoding 키가 이중 인코딩되지 않도록 serviceKey는 직접 결합
  const params = new URLSearchParams({
    numOfRows: '24',
    pageNo: '1',
    MobileOS: 'ETC',
    MobileApp: 'TourReactApp',
    _type: 'json',
    arrange: 'O', // 대표이미지가 반드시 있는 제목순 정렬
    areaCode,
  });

  const url = `${BASE_URL}?serviceKey=${serviceKey}&${params.toString()}`;
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`API 요청 실패 (HTTP ${response.status})`);
  }

  const data = await response.json();
  const header = data?.response?.header;

  if (header?.resultCode !== '0000') {
    throw new Error(header?.resultMsg || '관광정보 API 응답 오류');
  }

  const rawItems = data?.response?.body?.items?.item;
  if (!rawItems) return [];

  // 결과가 1건일 때 객체로 내려오는 경우를 대비해 배열로 정규화
  const items = Array.isArray(rawItems) ? rawItems : [rawItems];

  return items
    .filter((item) => item.firstimage || item.firstimage2)
    .map((item) => ({
      id: item.contentid,
      title: item.title,
      address: item.addr1 || '주소 정보 없음',
      image: (item.firstimage || item.firstimage2).replace(/^http:\/\//i, 'https://'),
      tel: item.tel || '',
    }));
}