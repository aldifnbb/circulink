import unittest
from mesin import lots,eligible,solve,receipt,greedy
class TestCUVAVE(unittest.TestCase):
    def setUp(self):
        self.rows=lots()
        self.ok=eligible(self.rows,95)
        self.p=solve(self.ok,1000,5000)
    def rec(self,events):
        return receipt(self.rows,self.p,95,5000,0,events)
    def test_minimum(self):
        self.assertEqual([self.p['total'],self.p['km']],[3730000,28])
        self.assertEqual(greedy(self.ok,1000,5000)['total'],3922000)
    def test_margin(self):self.assertNotIn('PET-04',[a['id'] for a in self.ok])
    def test_incomplete_evidence(self):self.assertNotIn('PET-07',[a['id'] for a in self.ok])
    def test_short(self):self.assertIsNone(solve(self.ok,2651,5000))
    def test_zero(self):self.assertRaises(ValueError,solve,self.ok,0,5000)
    def test_min_grade_inclusive(self):self.assertIn('PET-02',[a['id'] for a in self.ok])
    def test_distance(self):
        p=solve(self.ok,500,2500,2)
        self.assertEqual((p['total'],p['km']),(1835000,24))
    def test_no_receipt(self):self.assertRaises(ValueError,self.rec,[])
    def test_dupe(self):self.assertRaises(ValueError,self.rec,[('PET-01',400,99)]*2)
    def test_overweight(self):self.assertRaises(ValueError,self.rec,[('PET-01',401,99)])
    def test_invalid_grade(self):self.assertRaises(ValueError,self.rec,[('PET-01',400,101)])
    def test_hold(self):
        r=self.rec([('PET-01',360,94),('PET-03',600,99)])
        self.assertEqual(r['kekurangan'],400)
        self.assertEqual(r['catatan']['PET-01']['tahan'],360)
    def test_top_up(self):
        r=self.rec([('PET-01',360,97),('PET-03',600,99)])
        self.assertEqual(r['pengganti']['alokasi'],{'PET-08':40})
        self.assertEqual(r['pengganti']['total'],190000)
    def test_in_balance(self):
        r=self.rec([('PET-01',400,95),('PET-03',600,99)])
        self.assertEqual(r['diterima'],1000)
        self.assertIsNone(r['pengganti'])
if __name__=='__main__':unittest.main(verbosity=2)
