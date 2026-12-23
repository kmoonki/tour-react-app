import { useEffect, useState } from 'react';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase';
import { AREA_LIST } from './constants/areas';
import { fetchTourByArea } from './services/tourApi';
import './App.css';

// 사용자 활동(최근 선택 지역)을 저장·갱신할 고정 문서 경로
const ACTIVITY_DOC_REF = doc(db, 'userActivity', 'latestRegion');

function App() {
  const [selectedArea, setSelectedArea] = useState('');
  const [selectedAreaName, setSelectedAreaName] = useState('');
  const [tourList, setTourList] = useState([]);
  const [hasVisibleList, setHasVisibleList] = useState(false);
  const [loading, setLoading] = useState(false);
  const [initializing, setInitializing] = useState(true);
  const [error, setError] = useState('');

  // 1. 초기 로딩: Firebase에 저장된 지역 정보가 있는지 확인
  useEffect(() => {
    const loadSavedRegion = async () => {
      try {
        const snapshot = await getDoc(ACTIVITY_DOC_REF);

        if (snapshot.exists()) {
          const savedData = snapshot.data();
          if (savedData?.areaCode) {
            setSelectedArea(savedData.areaCode);
            setSelectedAreaName(savedData.areaName || '');
            await loadTourData(savedData.areaCode);
            setHasVisibleList(true);
          }
        } else {
          // 저장된 지역 정보가 없으면 목록 뷰를 보이지 않도록 유지
          setHasVisibleList(false);
        }
      } catch (err) {
        console.error('초기 Firebase 조회 오류:', err);
        setError('저장된 지역 정보를 불러오는 중 오류가 발생했습니다.');
      } finally {
        setInitializing(false);
      }
    };

    loadSavedRegion();
  }, []);

  // 공공데이터포털 API 호출 헬퍼
  const loadTourData = async (areaCode) => {
    setLoading(true);
    setError('');
    try {
      const items = await fetchTourByArea(areaCode);
      setTourList(items);
    } catch (err) {
      console.error('관광정보 조회 오류:', err);
      setError(err.message || '관광정보를 불러오지 못했습니다.');
      setTourList([]);
    } finally {
      setLoading(false);
    }
  };

  // 2. 사용자가 지역을 선택할 때마다 API 조회 + Firebase 업데이트
  const handleAreaChange = async (e) => {
    const areaCode = e.target.value;
    if (!areaCode) return;

    const areaObj = AREA_LIST.find((item) => item.code === areaCode);
    const areaName = areaObj ? areaObj.name : '';

    setSelectedArea(areaCode);
    setSelectedAreaName(areaName);
    setHasVisibleList(true);

    // API 호출과 Firebase 저장(업데이트)을 병렬 실행
    await Promise.all([
      loadTourData(areaCode),
      saveSelectedRegion(areaCode, areaName),
    ]);
  };

  // Firebase 문서 업데이트 (선택할 때마다 최신 지역 정보로 덮어쓰기)
  const saveSelectedRegion = async (areaCode, areaName) => {
    try {
      await setDoc(ACTIVITY_DOC_REF, {
        areaCode,
        areaName,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      console.error('Firebase 저장 오류:', err);
      setError('선택한 지역을 Firebase에 저장하는 데 실패했습니다.');
    }
  };

  return (
    <div className="app-container">
      <header className="app-header">
        <h1>대한민국 지역별 관광정보</h1>
        <p>지역을 선택하면 관광지 이미지를 조회하고 선택 기록을 Firebase에 자동 저장합니다.</p>
      </header>

      <section className="control-panel">
        <label htmlFor="area-select" className="select-label">
          조회할 지역 선택
        </label>
        <select
          id="area-select"
          className="area-select"
          value={selectedArea}
          onChange={handleAreaChange}
          disabled={initializing || loading}
        >
          <option value="">-- 지역을 선택하세요 --</option>
          {AREA_LIST.map((area) => (
            <option key={area.code} value={area.code}>
              {area.name}
            </option>
          ))}
        </select>
      </section>

      {error && <div className="status-message error">{error}</div>}

      {/* 저장된 지역 정보가 있거나 사용자가 지역을 선택한 경우에만 목록 뷰 표시 */}
      {!initializing && hasVisibleList && (
        <main className="tour-section">
          <div className="section-header">
            <h2>{selectedAreaName} 추천 관광지</h2>
            <span className="count-badge">총 {tourList.length}건</span>
          </div>

          {loading ? (
            <div className="status-message">관광정보를 불러오는 중입니다...</div>
          ) : tourList.length === 0 ? (
            <div className="status-message">표시할 이미지 관광정보가 없습니다.</div>
          ) : (
            <div className="card-grid">
              {tourList.map((tour) => (
                <article key={tour.id} className="tour-card">
                  <div className="image-wrapper">
                    <img
                      src={tour.image}
                      alt={tour.title}
                      loading="lazy"
                    />
                  </div>
                  <div className="card-body">
                    <h3 className="card-title">{tour.title}</h3>
                    <p className="card-address">{tour.address}</p>
                  </div>
                </article>
              ))}
            </div>
          )}
        </main>
      )}
    </div>
  );
}

export default App;